import { type User, type InsertUser, type EmergencyContact, type InsertEmergencyContact, type EmergencyAlert, type InsertEmergencyAlert, type AlertMessageTemplate, type InsertAlertMessageTemplate } from "@shared/schema";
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
  
  getAllMessageTemplates(): Promise<AlertMessageTemplate[]>;
  getMessageTemplate(id: string): Promise<AlertMessageTemplate | undefined>;
  getDefaultMessageTemplate(): Promise<AlertMessageTemplate | undefined>;
  createMessageTemplate(template: InsertAlertMessageTemplate): Promise<AlertMessageTemplate>;
  updateMessageTemplate(id: string, template: InsertAlertMessageTemplate): Promise<AlertMessageTemplate | undefined>;
  deleteMessageTemplate(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private contacts: Map<string, EmergencyContact>;
  private alerts: Map<string, EmergencyAlert>;
  private templates: Map<string, AlertMessageTemplate>;

  constructor() {
    this.users = new Map();
    this.contacts = new Map();
    this.alerts = new Map();
    this.templates = new Map();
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

  async getAllMessageTemplates(): Promise<AlertMessageTemplate[]> {
    return Array.from(this.templates.values()).sort((a, b) => {
      if (a.isDefault !== b.isDefault) return b.isDefault ? 1 : -1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  async getMessageTemplate(id: string): Promise<AlertMessageTemplate | undefined> {
    return this.templates.get(id);
  }

  async getDefaultMessageTemplate(): Promise<AlertMessageTemplate | undefined> {
    return Array.from(this.templates.values()).find(t => t.isDefault);
  }

  async createMessageTemplate(insertTemplate: InsertAlertMessageTemplate): Promise<AlertMessageTemplate> {
    const id = randomUUID();
    if (insertTemplate.isDefault) {
      this.templates.forEach(t => t.isDefault = false);
    }
    const template: AlertMessageTemplate = {
      ...insertTemplate,
      id,
      createdAt: new Date(),
    };
    this.templates.set(id, template);
    return template;
  }

  async updateMessageTemplate(id: string, insertTemplate: InsertAlertMessageTemplate): Promise<AlertMessageTemplate | undefined> {
    const existing = this.templates.get(id);
    if (!existing) return undefined;
    
    if (insertTemplate.isDefault) {
      this.templates.forEach((t, key) => {
        if (key !== id) t.isDefault = false;
      });
    }
    
    const updated: AlertMessageTemplate = {
      ...insertTemplate,
      id,
      createdAt: existing.createdAt,
    };
    this.templates.set(id, updated);
    return updated;
  }

  async deleteMessageTemplate(id: string): Promise<boolean> {
    return this.templates.delete(id);
  }
}

import { db } from "./db";
import { emergencyContacts, emergencyAlerts, users, alertMessageTemplates } from "@shared/schema";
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

  async getAllMessageTemplates(): Promise<AlertMessageTemplate[]> {
    return await db
      .select()
      .from(alertMessageTemplates)
      .orderBy(desc(alertMessageTemplates.isDefault), desc(alertMessageTemplates.createdAt));
  }

  async getMessageTemplate(id: string): Promise<AlertMessageTemplate | undefined> {
    const result = await db.select().from(alertMessageTemplates).where(eq(alertMessageTemplates.id, id));
    return result[0];
  }

  async getDefaultMessageTemplate(): Promise<AlertMessageTemplate | undefined> {
    const result = await db.select().from(alertMessageTemplates).where(eq(alertMessageTemplates.isDefault, true));
    return result[0];
  }

  async createMessageTemplate(insertTemplate: InsertAlertMessageTemplate): Promise<AlertMessageTemplate> {
    // If setting this as default, unset any existing defaults
    if (insertTemplate.isDefault) {
      await db.update(alertMessageTemplates).set({ isDefault: false });
    }
    const result = await db.insert(alertMessageTemplates).values(insertTemplate).returning();
    return result[0];
  }

  async updateMessageTemplate(id: string, insertTemplate: InsertAlertMessageTemplate): Promise<AlertMessageTemplate | undefined> {
    // If setting this as default, unset any existing defaults
    if (insertTemplate.isDefault) {
      await db.update(alertMessageTemplates).set({ isDefault: false }).where(sql`${alertMessageTemplates.id} != ${id}`);
    }
    const result = await db
      .update(alertMessageTemplates)
      .set(insertTemplate)
      .where(eq(alertMessageTemplates.id, id))
      .returning();
    return result[0];
  }

  async deleteMessageTemplate(id: string): Promise<boolean> {
    const result = await db.delete(alertMessageTemplates).where(eq(alertMessageTemplates.id, id)).returning();
    return result.length > 0;
  }
}

export const storage = new DbStorage();
