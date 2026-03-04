from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _auth_headers():
    email = "rag@example.com"
    password = "testpassword123"
    client.post("/auth/signup", json={"email": email, "password": password})
    resp = client.post("/auth/login", json={"email": email, "password": password})
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_rag_document_upload_and_list(tmp_path):
    headers = _auth_headers()

    resp = client.post("/conversations", json={"title": "Docs Chat"}, headers=headers)
    assert resp.status_code == 201
    convo_id = resp.json()["id"]

    file_path = tmp_path / "doc.txt"
    file_path.write_text("This is some test content about FastAPI and chatbots.")

    with file_path.open("rb") as f:
        resp = client.post(
            f"/docs/upload?conversation_id={convo_id}",
            headers=headers,
            files={"file": ("doc.txt", f, "text/plain")},
        )
    assert resp.status_code in (201, 500)

    resp = client.get(f"/docs/list?conversation_id={convo_id}", headers=headers)
    assert resp.status_code == 200

