
import { evaluateDetectionRules } from "../controllers/securityController.js";

describe("IDS Detection Engine Tests", () => {

  // Test 1: Brute-force detection
  test("Should detect brute-force attacks after repeated login failures", async () => {

    const createAlert = async (data) => data;

    const alerts = await evaluateDetectionRules(
      {
        eventType: "AUTH_FAILURE",
        sourceIp: "192.0.2.10",
        actorEmail: "test@example.com",
        source: "test_simulation",
        isTest: true,
      },
      {
        countRecent: async () => 3,
        createAlert,
      }
    );

    expect(alerts.length).toBe(1);

    expect(alerts[0].eventType).toBe("BRUTE_FORCE");

    expect(alerts[0].severity).toBe("High");

    expect(alerts[0].ruleTriggered).toBe(
      "RULE-AUTH-BF-01"
    );

  });


  // Test 2: Critical brute-force detection
  test("Should classify five or more failed logins as Critical", async () => {

    const alerts = await evaluateDetectionRules(
      {
        eventType: "AUTH_FAILURE",
        sourceIp: "192.0.2.20",
        actorEmail: "test@example.com",
        source: "test_simulation",
        isTest: true,
      },
      {
        countRecent: async () => 5,
        createAlert: async (data) => data,
      }
    );

    expect(alerts.length).toBe(1);

    expect(alerts[0].severity).toBe("Critical");

  });


  // Test 3: Suspicious login detection
  test("Should detect successful login after repeated failures", async () => {

    const alerts = await evaluateDetectionRules(
      {
        eventType: "AUTH_SUCCESS",
        sourceIp: "192.0.2.30",
        actorEmail: "test@example.com",
        source: "test_simulation",
        isTest: true,
      },
      {
        countRecent: async () => 2,
        createAlert: async (data) => data,
      }
    );

    expect(alerts.length).toBe(1);

    expect(alerts[0].eventType).toBe(
      "SUSPICIOUS_LOGIN"
    );

    expect(alerts[0].severity).toBe("High");

    expect(alerts[0].ruleTriggered).toBe(
      "RULE-AUTH-COMP-03"
    );

  });


  // Test 4: Suspicious IP detection
  test("Should detect suspicious IP activity", async () => {

    const alerts = await evaluateDetectionRules(
      {
        eventType: "PORT_SCAN",
        sourceIp: "192.0.2.40",
        source: "test_simulation",
        isTest: true,
      },
      {
        countRecent: async () => 4,
        createAlert: async (data) => data,
      }
    );

    expect(alerts.length).toBe(1);

    expect(alerts[0].eventType).toBe(
      "SUSPICIOUS_IP"
    );

    expect(alerts[0].severity).toBe("High");

    expect(alerts[0].ruleTriggered).toBe(
      "RULE-IP-REP-02"
    );

  });


  // Test 5: No alert below detection threshold
  test("Should not generate brute-force alert below threshold", async () => {

    const alerts = await evaluateDetectionRules(
      {
        eventType: "AUTH_FAILURE",
        sourceIp: "192.0.2.50",
        actorEmail: "test@example.com",
        source: "test_simulation",
        isTest: true,
      },
      {
        countRecent: async () => 2,
        createAlert: async (data) => data,
      }
    );

    expect(alerts.length).toBe(0);

  });


  // Test 6: Normal successful login
  test("Should not generate suspicious login alert without prior failures", async () => {

    const alerts = await evaluateDetectionRules(
      {
        eventType: "AUTH_SUCCESS",
        sourceIp: "192.0.2.60",
        source: "test_simulation",
        isTest: true,
      },
      {
        countRecent: async () => 0,
        createAlert: async (data) => data,
      }
    );

    expect(alerts.length).toBe(0);

  });

});
