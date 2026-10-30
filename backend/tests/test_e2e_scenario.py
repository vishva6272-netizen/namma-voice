import pytest
import uuid
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.asyncio
async def test_full_14_step_civic_lifecycle():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Step 1: A citizen registers and signs in
        citizen_email = f"citizen.{uuid.uuid4().hex[:6]}@nammavoice.org"
        reg_res = await client.post("/api/v1/auth/register", json={
            "email": citizen_email,
            "password": "CitizenSecurePassword123!",
            "full_name": "Karthik Subramanian",
            "locality": "Adyar",
            "role": "CITIZEN"
        })
        assert reg_res.status_code == 201
        citizen_token = reg_res.json()["access_token"]
        citizen_headers = {"Authorization": f"Bearer {citizen_token}"}

        # Step 2: The citizen reports a pothole with a location and photo
        categories_res = await client.get("/api/v1/categories")
        categories = categories_res.json()
        pothole_cat = next((c for c in categories if "pothole" in c["slug"]), categories[0])

        report_res = await client.post("/api/v1/issues", headers=citizen_headers, json={
            "title": "Severe Sunken Road Trench opposite Gandhi Nagar Club",
            "description": "Hazardous road depression after underground pipe repair. Two cyclists fell today.",
            "category_id": pothole_cat["id"],
            "priority": "HIGH",
            "address": "4th Main Road, Gandhi Nagar, Adyar",
            "locality": "Adyar",
            "city": "Chennai",
            "latitude": 13.0067,
            "longitude": 80.2570,
            "is_anonymous": False,
            "attachment_urls": ["/uploads/sample-pothole-evidence.jpg"]
        })
        assert report_res.status_code == 201
        issue = report_res.json()
        issue_id = issue["id"]
        assert issue["status"] == "SUBMITTED"

        # Step 3: An authorised moderator reviews the issue
        mod_login = await client.post("/api/v1/auth/login", json={
            "email": "moderator@nammavoice.org",
            "password": "ModeratorPassword123!"
        })
        mod_token = mod_login.json()["access_token"]
        mod_headers = {"Authorization": f"Bearer {mod_token}"}

        mod_review_res = await client.post(f"/api/v1/issues/{issue_id}/status", headers=mod_headers, json={
            "new_status": "UNDER_REVIEW",
            "comment": "Field verification scheduled with Adyar ward inspectors."
        })
        assert mod_review_res.status_code == 200
        assert mod_review_res.json()["status"] == "UNDER_REVIEW"

        # Step 4: The issue is marked ready for partner matching
        verify_res = await client.post(f"/api/v1/issues/{issue_id}/status", headers=mod_headers, json={
            "new_status": "VERIFIED",
            "comment": "Site checked. Hazard confirmed genuine."
        })
        assert verify_res.status_code == 200

        match_ready_res = await client.post(f"/api/v1/issues/{issue_id}/status", headers=mod_headers, json={
            "new_status": "PARTNER_MATCHING",
            "comment": "Issue opened for community partnership mobilization."
        })
        assert match_ready_res.status_code == 200
        assert match_ready_res.json()["status"] == "PARTNER_MATCHING"

        # Step 5: The system recommends suitable demo organisations
        recs_res = await client.get(f"/api/v1/issues/{issue_id}/recommendations")
        assert recs_res.status_code == 200
        recs = recs_res.json()
        assert len(recs) > 0
        top_org = recs[0]
        assert top_org["match_score"] > 0
        assert "explanation" in top_org

        # Step 6: An authorised partner receives an invitation
        target_org = next(r for r in recs if "Green" in r["organisation_name"])
        invite_res = await client.post("/api/v1/collaborations/invitations", headers=mod_headers, json={
            "issue_id": issue_id,
            "recipient_org_id": target_org["organisation_id"],
            "message": "We invite your team to mobilize cold-asphalt patching and safety barricades."
        })
        assert invite_res.status_code == 201
        invitation = invite_res.json()
        inv_id = invitation["id"]

        # Step 7: The partner accepts the invitation
        partner_login = await client.post("/api/v1/auth/login", json={
            "email": "partner@nammavoice.org",
            "password": "PartnerPassword123!"
        })
        partner_token = partner_login.json()["access_token"]
        partner_headers = {"Authorization": f"Bearer {partner_token}"}

        accept_res = await client.post(f"/api/v1/collaborations/invitations/{inv_id}/respond", headers=partner_headers, json={
            "status": "ACCEPTED",
            "response_note": "Green Neighbourhood Collective will take lead on site barricading."
        })
        assert accept_res.status_code == 200
        assert accept_res.json()["status"] == "ACCEPTED"

        # Step 8: A collaboration workspace is created
        issue_after_accept = await client.get(f"/api/v1/issues/{issue_id}")
        assert issue_after_accept.json()["status"] == "IN_PROGRESS"
        assert issue_after_accept.json()["has_collaboration"] is True
        collab_id = issue_after_accept.json()["collaboration_id"]

        collab_res = await client.get(f"/api/v1/collaborations/{collab_id}", headers=partner_headers)
        assert collab_res.status_code == 200
        collab_data = collab_res.json()
        assert collab_data["status"] == "ACTIVE"

        # Step 9: A task is assigned to a team member
        task_res = await client.post(f"/api/v1/collaborations/{collab_id}/tasks", headers=partner_headers, json={
            "title": "Install high-visibility reflective warning drums",
            "description": "Place safety drums at both approaches of Gandhi Nagar 4th Main.",
            "priority": "HIGH"
        })
        assert task_res.status_code == 201
        task_id = task_res.json()["id"]

        # Step 10: A volunteer applies to an opportunity
        opp_res = await client.post("/api/v1/volunteers/opportunities", headers=partner_headers, json={
            "collaboration_id": collab_id,
            "title": "Adyar Trench Marshalling and Cold Patch Assist",
            "description": "Marshall pedestrian flow while asphalt compaction is carried out.",
            "capacity": 10,
            "location": "Gandhi Nagar 4th Main Road, Adyar"
        })
        assert opp_res.status_code == 201
        opp_id = opp_res.json()["id"]

        apply_res = await client.post(f"/api/v1/volunteers/opportunities/{opp_id}/apply", headers=citizen_headers, json={
            "message": "Resident living 200m away, available on Saturday morning."
        })
        assert apply_res.status_code == 201
        assert apply_res.json()["status"] == "PENDING"

        # Step 11: The partner records a progress update and resource contribution
        contrib_res = await client.post(f"/api/v1/collaborations/{collab_id}/contributions", headers=partner_headers, json={
            "resource_type": "MATERIALS",
            "description": "12 bags cold-mix all-weather asphalt emulsion",
            "quantity_or_hours": "300 kg"
        })
        assert contrib_res.status_code == 201
        contrib_id = contrib_res.json()["id"]

        # Mark task completed and contribution delivered
        await client.patch(f"/api/v1/collaborations/tasks/{task_id}", headers=partner_headers, json={
            "status": "COMPLETED"
        })
        await client.patch(f"/api/v1/collaborations/contributions/{contrib_id}", headers=partner_headers, json={
            "fulfilment_status": "DELIVERED"
        })

        # Add official comment
        await client.post(f"/api/v1/issues/{issue_id}/comments", headers=partner_headers, json={
            "content": "Pothole filled and tamped with cold emulsion mix. Warning tape kept until curing."
        })

        # Step 12: The issue is marked resolved by an authorised role
        resolve_res = await client.post(f"/api/v1/issues/{issue_id}/status", headers=partner_headers, json={
            "new_status": "RESOLVED",
            "comment": "Road surface leveled and verified smooth for traffic flow."
        })
        assert resolve_res.status_code == 200
        assert resolve_res.json()["status"] == "RESOLVED"

        # Step 13: The citizen sees the updated timeline and submits feedback
        citizen_view = await client.get(f"/api/v1/issues/{issue_id}", headers=citizen_headers)
        assert citizen_view.status_code == 200
        assert citizen_view.json()["status"] == "RESOLVED"
        assert len(citizen_view.json()["status_history"]) >= 4

        feedback_res = await client.post(f"/api/v1/issues/{issue_id}/feedback", headers=citizen_headers, json={
            "rating": 5,
            "comments": "Superb work by Green Collective! The trench is smooth now and safe for school vans."
        })
        assert feedback_res.status_code == 201
        assert feedback_res.json()["rating"] == 5

        # Step 14: The dashboards reflect the changes
        admin_login = await client.post("/api/v1/auth/login", json={
            "email": "admin@nammavoice.org",
            "password": "AdminPassword123!"
        })
        admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        admin_dash = await client.get("/api/v1/dashboards/admin", headers=admin_headers)
        assert admin_dash.status_code == 200
        dash_metrics = admin_dash.json()
        assert dash_metrics["resolved_issues"] >= 1
        assert dash_metrics["total_issues"] >= 1
