import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
from app.core.database import SessionLocal
from app.models.enums import UserRole, IssueStatus

@pytest.mark.asyncio
async def test_health_check():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Test root /health endpoint
        res_root = await client.get("/health")
        assert res_root.status_code == 200
        assert res_root.json()["status"] == "healthy"

        # Test /api/health endpoint
        response = await client.get("/api/health")
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"

@pytest.mark.asyncio
async def test_auth_and_security():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Login with demo admin account
        admin_res = await client.post("/api/v1/auth/login", json={
            "email": "admin@nammavoice.org",
            "password": "AdminPassword123!"
        })
        assert admin_res.status_code == 200
        admin_data = admin_res.json()
        assert "access_token" in admin_data
        assert admin_data["role"] == "ADMIN"
        assert "hashed_password" not in admin_data

        # 2. Rejection of invalid password
        bad_res = await client.post("/api/v1/auth/login", json={
            "email": "admin@nammavoice.org",
            "password": "WrongPassword!"
        })
        assert bad_res.status_code == 401

        # 3. Successful Citizen Registration
        unique_email = "test.citizen.reg@example.com"
        reg_res = await client.post("/api/v1/auth/register", json={
            "email": unique_email,
            "password": "ValidPassword123!",
            "full_name": "Test Citizen Raman",
            "role": "CITIZEN",
            "locality": "Adyar"
        })
        assert reg_res.status_code in [201, 400] # 201 on first run, 400 if already exists

        # 4. Duplicate Registration Rejection
        dup_res = await client.post("/api/v1/auth/register", json={
            "email": "citizen@nammavoice.org",
            "password": "ValidPassword123!",
            "full_name": "Duplicate Test",
            "role": "CITIZEN"
        })
        assert dup_res.status_code == 400

        # 5. Security: Prevention of Self-Assigning Privileged ADMIN Role on Registration
        escalate_email = "privilege.test@example.com"
        esc_res = await client.post("/api/v1/auth/register", json={
            "email": escalate_email,
            "password": "ValidPassword123!",
            "full_name": "Escalation Test",
            "role": "ADMIN" # Attempt privilege escalation
        })
        if esc_res.status_code == 201:
            # Backend must have downgraded to CITIZEN
            assert esc_res.json()["role"] == "CITIZEN"

@pytest.mark.asyncio
async def test_issues_workflow():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Sign in as Citizen
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "citizen@nammavoice.org",
            "password": "CitizenPassword123!"
        })
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 1. Fetch categories
        cat_res = await client.get("/api/v1/categories")
        assert cat_res.status_code == 200
        categories = cat_res.json()
        assert len(categories) >= 5
        cat_id = categories[0]["id"]

        # 2. Report a new issue
        issue_res = await client.post("/api/v1/issues", headers=headers, json={
            "title": "Unpaved Deep Trench Near Bus Stand",
            "description": "Hazardous road opening causing dangerous traffic holdups.",
            "category_id": cat_id,
            "priority": "HIGH",
            "address": "Opposite Bus Terminal, Guindy",
            "locality": "Guindy",
            "city": "Chennai",
            "latitude": 13.0067,
            "longitude": 80.2025,
            "is_anonymous": False
        })
        assert issue_res.status_code == 201
        new_issue = issue_res.json()
        issue_id = new_issue["id"]
        assert new_issue["status"] == "SUBMITTED"

        # 3. Follow / Unfollow
        follow_res = await client.post(f"/api/v1/issues/{issue_id}/follow", headers=headers)
        assert follow_res.status_code == 200
        assert follow_res.json()["followed"] is True

        # 4. Comments
        comment_res = await client.post(f"/api/v1/issues/{issue_id}/comments", headers=headers, json={
            "content": "Local ward residents have noticed this since Monday."
        })
        assert comment_res.status_code == 201
        assert "content" in comment_res.json()

        # 5. Partner Recommendations (Smart Matching)
        recom_res = await client.get(f"/api/v1/issues/{issue_id}/recommendations")
        assert recom_res.status_code == 200
        recommendations = recom_res.json()
        assert len(recommendations) > 0
        assert "match_score" in recommendations[0]
        assert "explanation" in recommendations[0]

        # 6. Status transition permission check: Citizen cannot set status to VERIFIED
        fail_status_res = await client.post(f"/api/v1/issues/{issue_id}/status", headers=headers, json={
            "new_status": "VERIFIED",
            "comment": "Self-verifying"
        })
        assert fail_status_res.status_code == 403

        # 7. Login as Moderator and update to VERIFIED
        mod_login = await client.post("/api/v1/auth/login", json={
            "email": "moderator@nammavoice.org",
            "password": "ModeratorPassword123!"
        })
        mod_token = mod_login.json()["access_token"]
        mod_headers = {"Authorization": f"Bearer {mod_token}"}

        mod_status_res = await client.post(f"/api/v1/issues/{issue_id}/status", headers=mod_headers, json={
            "new_status": "VERIFIED",
            "comment": "Field verification verified by civic ward inspector."
        })
        assert mod_status_res.status_code == 200
        assert mod_status_res.json()["status"] == "VERIFIED"

@pytest.mark.asyncio
async def test_collaboration_and_volunteers():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Login as Partner
        partner_login = await client.post("/api/v1/auth/login", json={
            "email": "partner@nammavoice.org",
            "password": "PartnerPassword123!"
        })
        partner_token = partner_login.json()["access_token"]
        partner_headers = {"Authorization": f"Bearer {partner_token}"}

        # 1. Partner Dashboard
        dash_res = await client.get("/api/v1/dashboards/partner", headers=partner_headers)
        assert dash_res.status_code == 200
        assert "active_collaborations" in dash_res.json()

        # 2. Get existing collaboration
        collabs_res = await client.get("/api/v1/collaborations", headers=partner_headers)
        assert collabs_res.status_code == 200
        collabs = collabs_res.json()
        assert len(collabs) > 0
        collab_id = collabs[0]["id"]

        # 3. Create a task in collaboration
        task_res = await client.post(f"/api/v1/collaborations/{collab_id}/tasks", headers=partner_headers, json={
            "title": "Coordinate volunteer safety vests and badges",
            "description": "Procure and check equipment before site commencement.",
            "priority": "HIGH"
        })
        assert task_res.status_code == 201
        task_id = task_res.json()["id"]

        # 4. Update task status to IN_PROGRESS
        update_task_res = await client.patch(f"/api/v1/collaborations/tasks/{task_id}", headers=partner_headers, json={
            "status": "IN_PROGRESS"
        })
        assert update_task_res.status_code == 200
        assert update_task_res.json()["status"] == "IN_PROGRESS"

        # 5. Record Resource Contribution
        contrib_res = await client.post(f"/api/v1/collaborations/{collab_id}/contributions", headers=partner_headers, json={
            "resource_type": "MATERIALS",
            "description": "Quick-curing asphalt cold-mix emulsion",
            "quantity_or_hours": "10 bags"
        })
        assert contrib_res.status_code == 201
        assert contrib_res.json()["fulfilment_status"] == "PLEDGED"

        # 6. Volunteer Opportunities & Application
        opps_res = await client.get("/api/v1/volunteers/opportunities")
        assert opps_res.status_code == 200
        opps = opps_res.json()
        assert len(opps) > 0

        # Citizen views their notifications
        citizen_login = await client.post("/api/v1/auth/login", json={
            "email": "citizen@nammavoice.org",
            "password": "CitizenPassword123!"
        })
        citizen_headers = {"Authorization": f"Bearer {citizen_login.json()['access_token']}"}
        notif_res = await client.get("/api/v1/notifications", headers=citizen_headers)
        assert notif_res.status_code == 200
        assert isinstance(notif_res.json(), list)

@pytest.mark.asyncio
async def test_admin_dashboard_metrics():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        admin_login = await client.post("/api/v1/auth/login", json={
            "email": "admin@nammavoice.org",
            "password": "AdminPassword123!"
        })
        admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        admin_dash = await client.get("/api/v1/dashboards/admin", headers=admin_headers)
        assert admin_dash.status_code == 200
        data = admin_dash.json()
        assert data["total_users"] > 0
        assert data["total_issues"] > 0
        assert len(data["category_distribution"]) > 0
        assert len(data["status_distribution"]) > 0

        # Check public landing statistics
        pub_stats = await client.get("/api/v1/dashboards/public-stats")
        assert pub_stats.status_code == 200
        p_data = pub_stats.json()
        assert p_data["total_issues"] > 0
        assert p_data["verified_organisations"] > 0

