import { describe, it, expect } from "vitest";
import { 
  usernameSchema, 
  passwordSchema, 
  nrpSchema, 
  namaSchema, 
  pangkatSchema, 
  jabatanSchema,
  csvRowSchema 
} from "@/lib/constants";

describe("validation schemas", () => {
  describe("usernameSchema", () => {
    it("accepts valid usernames", () => {
      expect(usernameSchema.safeParse("user123").success).toBe(true);
      expect(usernameSchema.safeParse("user.name").success).toBe(true);
      expect(usernameSchema.safeParse("user_name").success).toBe(true);
      expect(usernameSchema.safeParse("a1").success).toBe(false); // too short
      expect(usernameSchema.safeParse("1user").success).toBe(false); // starts with number
      expect(usernameSchema.safeParse("USER").success).toBe(false); // uppercase
    });
  });

  describe("passwordSchema", () => {
    it("accepts valid passwords", () => {
      expect(passwordSchema.safeParse("pass").success).toBe(true);
      expect(passwordSchema.safeParse("a".repeat(256)).success).toBe(true);
      expect(passwordSchema.safeParse("").success).toBe(false);
      expect(passwordSchema.safeParse("a".repeat(257)).success).toBe(false);
    });
  });

  describe("nrpSchema", () => {
    it("accepts valid NRP", () => {
      expect(nrpSchema.safeParse("123456").success).toBe(true);
      expect(nrpSchema.safeParse("123456789012").success).toBe(true);
      expect(nrpSchema.safeParse("12345").success).toBe(false);
      expect(nrpSchema.safeParse("1234567890123").success).toBe(false);
      expect(nrpSchema.safeParse("abc123").success).toBe(false);
    });
  });

  describe("namaSchema", () => {
    it("accepts valid names", () => {
      expect(namaSchema.safeParse("John Doe").success).toBe(true);
      expect(namaSchema.safeParse("Ab").success).toBe(false);
      expect(namaSchema.safeParse("a".repeat(101)).success).toBe(false);
    });
  });

  describe("pangkatSchema", () => {
    it("accepts valid pangkat", () => {
      expect(pangkatSchema.safeParse("Letnan Dua").success).toBe(true);
      expect(pangkatSchema.safeParse("").success).toBe(false);
      expect(pangkatSchema.safeParse("a".repeat(101)).success).toBe(false);
    });
  });

  describe("jabatanSchema", () => {
    it("accepts valid jabatan", () => {
      expect(jabatanSchema.safeParse("Komandan").success).toBe(true);
      expect(jabatanSchema.safeParse("").success).toBe(false);
      expect(jabatanSchema.safeParse("a".repeat(101)).success).toBe(false);
    });
  });

  describe("csvRowSchema", () => {
    it("validates complete CSV row", () => {
      const validRow = {
        nrp: "123456",
        nama: "John Doe",
        pangkat: "Letnan Dua",
        jabatan: "Komandan",
        username: "johndoe",
        password: "password123",
      };
      expect(csvRowSchema.safeParse(validRow).success).toBe(true);

      const invalidRow = {
        nrp: "12345",
        nama: "Jo",
        pangkat: "",
        jabatan: "",
        username: "1invalid",
        password: "",
      };
      const result = csvRowSchema.safeParse(invalidRow);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors.length).toBeGreaterThan(0);
      }
    });
  });
});