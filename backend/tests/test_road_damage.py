import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.asyncio
async def test_detection_endpoints():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # 1. Detection status endpoint
        res = await client.get("/api/v1/detection/status")
        assert res.status_code == 200
        data = res.json()
        assert "model_available" in data
        assert "supported_categories" in data
        assert len(data["supported_categories"]) >= 5

        # 2. Damage categories endpoint
        res_cat = await client.get("/api/v1/detection/categories")
        assert res_cat.status_code == 200
        cats = res_cat.json()
        cat_ids = [c["id"] for c in cats]
        assert "POTHOLE" in cat_ids
        assert "CRACKED_ROAD" in cat_ids
        assert "WATERLOGGING" in cat_ids

@pytest.mark.asyncio
async def test_coordinate_validation():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Login citizen
        login_res = await client.post("/api/v1/auth/login", json={
            "email": "citizen@nammavoice.org",
            "password": "CitizenPassword123!"
        })
        assert login_res.status_code == 200
        token = login_res.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Invalid latitude (> 90) must be rejected
        res_bad_lat = await client.post("/api/v1/issues", headers=headers, json={
            "title": "Invalid Coordinate Test",
            "description": "Testing rejection of out-of-bounds latitude.",
            "category_id": 1,
            "address": "Invalid Street",
            "locality": "Chennai",
            "latitude": 95.5,
            "longitude": 80.2
        })
        assert res_bad_lat.status_code == 422

        # Invalid longitude (> 180) must be rejected
        res_bad_lng = await client.post("/api/v1/issues", headers=headers, json={
            "title": "Invalid Coordinate Test",
            "description": "Testing rejection of out-of-bounds longitude.",
            "category_id": 1,
            "address": "Invalid Street",
            "locality": "Chennai",
            "latitude": 13.0,
            "longitude": 185.0
        })
        assert res_bad_lng.status_code == 422

@pytest.mark.asyncio
async def test_nearby_and_hotspot_queries():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Nearby query centered around Chennai
        nearby_res = await client.get("/api/v1/issues/nearby?latitude=13.0827&longitude=80.2707&radius_km=30")
        assert nearby_res.status_code == 200
        data = nearby_res.json()
        assert "total_found" in data
        assert "issues" in data
        assert isinstance(data["issues"], list)
        if len(data["issues"]) > 0:
            first_issue = data["issues"][0]
            assert "distance_km" in first_issue
            assert first_issue["latitude"] is not None
            assert first_issue["longitude"] is not None

        # Hotspots query
        hotspots_res = await client.get("/api/v1/issues/hotspots")
        assert hotspots_res.status_code == 200
        hotspot_data = hotspots_res.json()
        assert "total_reports" in hotspot_data
        assert "localities" in hotspot_data
        assert "damage_categories" in hotspot_data

@pytest.mark.asyncio
async def test_workflow_verification_and_resolution():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Admin login
        admin_res = await client.post("/api/v1/auth/login", json={
            "email": "admin@nammavoice.org",
            "password": "AdminPassword123!"
        })
        assert admin_res.status_code == 200
        admin_token = admin_res.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        # Citizen login
        citizen_res = await client.post("/api/v1/auth/login", json={
            "email": "citizen@nammavoice.org",
            "password": "CitizenPassword123!"
        })
        citizen_token = citizen_res.json()["access_token"]
        citizen_headers = {"Authorization": f"Bearer {citizen_token}"}

        # Citizen creates a genuine road damage report
        create_res = await client.post("/api/v1/issues", headers=citizen_headers, json={
            "title": "Severe Deep Pothole on Nelson Manickam Road",
            "description": "Hazardous crater causing traffic disruption.",
            "category_id": 1,
            "damage_type": "POTHOLE",
            "priority": "HIGH",
            "severity": "HIGH",
            "address": "Opposite Metha Nagar Junction, Nelson Manickam Road",
            "locality": "Aminjikarai",
            "latitude": 13.0712,
            "longitude": 80.2218,
            "location_type": "GPS",
            "location_accuracy": 3.8
        })
        assert create_res.status_code == 201
        created_issue = create_res.json()
        issue_id = created_issue["id"]
        assert created_issue["reference_id"].startswith("NV-RD-")
        assert created_issue["verification_status"] == "PENDING"

        # Citizen cannot verify (permission denied)
        verify_denied = await client.post(f"/api/v1/issues/{issue_id}/verify", headers=citizen_headers, json={
            "verification_status": "VERIFIED",
            "notes": "Citizen trying to self-verify"
        })
        assert verify_denied.status_code == 403

        # Admin verifies the report
        verify_res = await client.post(f"/api/v1/issues/{issue_id}/verify", headers=admin_headers, json={
            "verification_status": "VERIFIED",
            "notes": "Verified by ward road safety officer."
        })
        assert verify_res.status_code == 200
        assert verify_res.json()["verification_status"] == "VERIFIED"

        # Admin assigns department and team
        assign_res = await client.post(f"/api/v1/issues/{issue_id}/assign", headers=admin_headers, json={
            "assigned_department": "Greater Chennai Corporation Highways Wing",
            "assigned_team": "Central Zone Road Repair Unit 3",
            "notes": "Work order issued for cold-asphalt levelling."
        })
        assert assign_res.status_code == 200
        assert assign_res.json()["assigned_department"] == "Greater Chennai Corporation Highways Wing"

        # Update repair progress to 50%
        prog_res = await client.post(f"/api/v1/issues/{issue_id}/progress", headers=admin_headers, json={
            "repair_progress": 50,
            "notes": "Base gravel compacted. Asphalt levelling in progress."
        })
        assert prog_res.status_code == 200
        assert prog_res.json()["repair_progress"] == 50

        # Resolve issue with notes
        resolve_res = await client.post(f"/api/v1/issues/{issue_id}/resolve", headers=admin_headers, json={
            "resolution_notes": "Bituminous patching completed, compacted, and certified for smooth traffic.",
            "after_image_url": "https://example.com/resolved_proof.jpg"
        })
        assert resolve_res.status_code == 200
        resolved_data = resolve_res.json()
        assert resolved_data["status"] == "RESOLVED"
        assert resolved_data["repair_progress"] == 100
        assert resolved_data["resolution_notes"] is not None

