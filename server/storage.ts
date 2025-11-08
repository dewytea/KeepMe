import { type User, type InsertUser, type EmergencyContact, type InsertEmergencyContact, type EmergencyAlert, type InsertEmergencyAlert } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  getAllContacts(): Promise<EmergencyContact[]>;
  getContact(id: string): Promise<EmergencyContact | undefined>;
  createContact(contact: InsertEmergencyContact): Promise<EmergencyContact>;
  updateContact(id: string, contact: InsertEmergencyContact): Promise<EmergencyContact | undefined>;
  deleteContact(id: string): Promise<boolean>;
  
  getAllAlerts(): Promise<EmergencyAlert[]>;
  getAlert(id: string): Promise<EmergencyAlert | undefined>;
  createAlert(alert: InsertEmergencyAlert): Promise<EmergencyAlert>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private contacts: Map<string, EmergencyContact>;
  private alerts: Map<string, EmergencyAlert>;

  constructor() {
    this.users = new Map();
    this.contacts = new Map();
    this.alerts = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getAllContacts(): Promise<EmergencyContact[]> {
    return Array.from(this.contacts.values()).sort((a, b) => {
      const priorityOrder = { high: 0, normal: 1, low: 2 };
      const aPriority = priorityOrder[a.priority as keyof typeof priorityOrder] ?? 1;
      const bPriority = priorityOrder[b.priority as keyof typeof priorityOrder] ?? 1;
      
      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }
      
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  async getContact(id: string): Promise<EmergencyContact | undefined> {
    return this.contacts.get(id);
  }

  async createContact(insertContact: InsertEmergencyContact): Promise<EmergencyContact> {
    const id = randomUUID();
    const contact: EmergencyContact = {
      ...insertContact,
      id,
      createdAt: new Date(),
    };
    this.contacts.set(id, contact);
    return contact;
  }

  async updateContact(id: string, insertContact: InsertEmergencyContact): Promise<EmergencyContact | undefined> {
    const existing = this.contacts.get(id);
    if (!existing) {
      return undefined;
    }

    const updated: EmergencyContact = {
      ...insertContact,
      id,
      createdAt: existing.createdAt,
    };
    this.contacts.set(id, updated);
    return updated;
  }

  async deleteContact(id: string): Promise<boolean> {
    return this.contacts.delete(id);
  }

  async getAllAlerts(): Promise<EmergencyAlert[]> {
    return Array.from(this.alerts.values()).sort((a, b) => 
      new Date(b.triggeredAt).getTime() - new Date(a.triggeredAt).getTime()
    );
  }

  async getAlert(id: string): Promise<EmergencyAlert | undefined> {
    return this.alerts.get(id);
  }

  async createAlert(insertAlert: InsertEmergencyAlert): Promise<EmergencyAlert> {
    const id = randomUUID();
    const alert: EmergencyAlert = {
      ...insertAlert,
      id,
      triggeredAt: new Date(),
    };
    this.alerts.set(id, alert);
    return alert;
  }
}

import { db } from "./db";
import { emergencyContacts, emergencyAlerts, users } from "@shared/schema";
import { eq, desc, sql } from "drizzle-orm";

export class DbStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values(insertUser).returning();
    return result[0];
  }

  async getAllContacts(): Promise<EmergencyContact[]> {
    return await db
      .select()
      .from(emergencyContacts)
      .orderBy(
        sql`CASE ${emergencyContacts.priority} WHEN 'high' THEN 0 WHEN 'normal' THEN 1 WHEN 'low' THEN 2 END`,
        desc(emergencyContacts.createdAt)
      );
  }

  async getContact(id: string): Promise<EmergencyContact | undefined> {
    const result = await db.select().from(emergencyContacts).where(eq(emergencyContacts.id, id));
    return result[0];
  }

  async createContact(insertContact: InsertEmergencyContact): Promise<EmergencyContact> {
    const result = await db.insert(emergencyContacts).values(insertContact).returning();
    return result[0];
  }

  async updateContact(id: string, insertContact: InsertEmergencyContact): Promise<EmergencyContact | undefined> {
    const result = await db
      .update(emergencyContacts)
      .set(insertContact)
      .where(eq(emergencyContacts.id, id))
      .returning();
    return result[0];
  }

  async deleteContact(id: string): Promise<boolean> {
    const result = await db.delete(emergencyContacts).where(eq(emergencyContacts.id, id)).returning();
    return result.length > 0;
  }

  async getAllAlerts(): Promise<EmergencyAlert[]> {
    return await db
      .select()
      .from(emergencyAlerts)
      .orderBy(desc(emergencyAlerts.triggeredAt));
  }

  async getAlert(id: string): Promise<EmergencyAlert | undefined> {
    const result = await db.select().from(emergencyAlerts).where(eq(emergencyAlerts.id, id));
    return result[0];
  }

  async createAlert(insertAlert: InsertEmergencyAlert): Promise<EmergencyAlert> {
    const result = await db.insert(emergencyAlerts).values(insertAlert).returning();
    return result[0];
  }
}

export const storage = new DbStorage();
