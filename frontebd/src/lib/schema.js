import { z } from "zod";

export const registrationSchema = z.object({
  name: z
    .string()
    .min(2, "Name must contain at least 2 characters"),

  email: z
    .string()
    .email("Enter a valid email address"),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters"),

  house: z.enum([
    "Blue Team",
    "Incident Response",
    "Threat Intel",
    "Red Team",
    "Gryffindor",
    "Slytherin",
    "Ravenclaw",
    "Hufflepuff",
  ]),
});

export const loginSchema = z.object({
  email: z
    .string()
    .email("Enter a valid email address"),

  password: z
    .string()
    .min(6, "Password must contain at least 6 characters"),
});
