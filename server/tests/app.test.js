
import request from "supertest";
import app from "../app.js";

describe("SentinelIDS API Tests", () => {

  // Test 1: Server health check
  test("GET / should return API running message", async () => {

    const response = await request(app)
      .get("/");

    expect(response.status).toBe(200);

    expect(response.body).toEqual({
      message: "SentinelIDS API is running!",
    });

  });


  // Test 2: Protected security endpoint
  test("GET /api/security/overview should reject unauthenticated users", async () => {

    const response = await request(app)
      .get("/api/security/overview");

    expect(response.status).toBe(401);

    expect(response.body.message).toBe(
      "Please log in first."
    );

  });


  // Test 3: Protected scanner endpoint
  test("GET /api/scanner/targets should reject unauthenticated users", async () => {

    const response = await request(app)
      .get("/api/scanner/targets");

    expect(response.status).toBe(401);

    expect(response.body.message).toBe(
      "Please log in first."
    );

  });


  // Test 4: Invalid endpoint
  test("Unknown API route should return 404", async () => {

    const response = await request(app)
      .get("/api/invalid-route");

    expect(response.status).toBe(404);

    expect(response.body.message).toBe(
      "API route not found."
    );

  });

});
