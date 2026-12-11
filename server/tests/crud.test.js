
import { jest } from "@jest/globals";
import express from "express";
import request from "supertest";

// Mock Task database model
const mockCreate = jest.fn();
const mockFind = jest.fn();
const mockFindOne = jest.fn();
const mockFindOneAndDelete = jest.fn();

// Mock authentication middleware
jest.unstable_mockModule("../middleware/authMiddleware.js", () => ({
  default: (req, res, next) => {
    req.user = {
      email: "student@example.com",
      role: "student",
    };
    next();
  },
}));

jest.unstable_mockModule("../models/Task.js", () => ({
  default: {
    create: mockCreate,
    find: mockFind,
    findOne: mockFindOne,
    findOneAndDelete: mockFindOneAndDelete,
  },
}));

// Import actual routes after mocking
const { default: taskRoutes } = await import("../routes/taskRoutes.js");

// Create Express test application
const app = express();

app.use(express.json());
app.use("/api/tasks", taskRoutes);

// Sample task
const sampleTask = {
  _id: "task123",
  studentEmail: "student@example.com",
  title: "Network Security Assignment",
  description: "Complete security analysis",
  priority: "High",
  status: "Pending",
  save: jest.fn(),
};

describe("SentinelIDS CRUD Tests", () => {

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // CREATE
  test("Should create a new task", async () => {

    mockCreate.mockResolvedValue(sampleTask);

    const response = await request(app)
      .post("/api/tasks")
      .send({
        studentEmail: "student@example.com",
        title: "Network Security Assignment",
        description: "Complete security analysis",
        priority: "High",
      });

    expect(response.status).toBe(201);
    expect(response.body.message).toBe(
      "Assignment created successfully."
    );
    expect(mockCreate).toHaveBeenCalledTimes(1);

  });

  // READ
  test("Should retrieve tasks", async () => {

    mockFind.mockReturnValue({
      sort: jest.fn().mockResolvedValue([sampleTask]),
    });

    const response = await request(app)
      .get("/api/tasks")
      .query({
        studentEmail: "student@example.com",
      });

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0].title).toBe(
      "Network Security Assignment"
    );

  });

  // UPDATE
  test("Should update an existing task", async () => {

    const updatedTask = {
      ...sampleTask,
      title: "Updated Security Assignment",
      save: jest.fn().mockResolvedValue(true),
    };

    mockFindOne.mockResolvedValue(updatedTask);

    const response = await request(app)
      .put("/api/tasks/task123")
      .send({
        studentEmail: "student@example.com",
        title: "Updated Security Assignment",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      "Assignment updated successfully."
    );
    expect(updatedTask.save).toHaveBeenCalledTimes(1);

  });

  // DELETE
  test("Should delete an existing task", async () => {

    mockFindOneAndDelete.mockResolvedValue(sampleTask);

    const response = await request(app)
      .delete("/api/tasks/task123")
      .query({
        studentEmail: "student@example.com",
      });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe(
      "Assignment deleted successfully."
    );
    expect(mockFindOneAndDelete).toHaveBeenCalledTimes(1);

  });

});
