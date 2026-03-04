from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_signup_and_login_flow(monkeypatch):
    email = "test@example.com"
    password = "testpassword123"

    resp = client.post("/auth/signup", json={"email": email, "password": password})
    assert resp.status_code in (200, 400)

    resp = client.post("/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"

