from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _auth_headers():
    email = "conv@example.com"
    password = "testpassword123"
    client.post("/auth/signup", json={"email": email, "password": password})
    resp = client.post("/auth/login", json={"email": email, "password": password})
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_conversation_crud():
    headers = _auth_headers()

    resp = client.post("/conversations", json={"title": "My Chat"}, headers=headers)
    assert resp.status_code == 201
    convo = resp.json()
    convo_id = convo["id"]

    resp = client.get("/conversations", headers=headers)
    assert resp.status_code == 200
    assert any(c["id"] == convo_id for c in resp.json())

    resp = client.patch(
        f"/conversations/{convo_id}",
        json={"title": "Renamed Chat"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["title"] == "Renamed Chat"

    resp = client.delete(f"/conversations/{convo_id}", headers=headers)
    assert resp.status_code == 204

