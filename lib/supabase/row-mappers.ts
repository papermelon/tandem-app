import type {
  CareProfile,
  CareRecipient,
  CareSignal,
  DocumentRecord,
  FamilyMember,
  Handover,
  Task,
  TimelineItem
} from "@/lib/types";

export type FlatMemberRow = {
  id: string;
  name: string;
  role: string;
  avatar: string;
  phone?: string;
  is_default_caregiver?: boolean;
  category_preferences?: FamilyMember["categoryPreferences"];
  load_capacity_pct?: number;
};

export type CircleMemberRow = {
  users?: FlatMemberRow | FlatMemberRow[] | null;
};

export type CareRecipientRow = {
  id: string;
  name: string;
  age: number;
  context: string;
  address: string;
  care_circle_id: string;
  relationship?: string | null;
  country?: string | null;
  phone?: string | null;
  care_profile?: unknown;
};

export function hasCareProfile(profile: unknown): profile is CareProfile {
  if (typeof profile !== "object" || profile === null || !("sections" in profile)) return false;
  return Array.isArray(profile.sections) && profile.sections.length > 0;
}

export function mapFlatMemberRow(user: FlatMemberRow): FamilyMember {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    avatar: user.avatar,
    phone: user.phone,
    isDefaultCaregiver: user.is_default_caregiver,
    categoryPreferences: user.category_preferences ?? [],
    loadCapacityPct: user.load_capacity_pct ?? 100
  };
}

export function mapFlatMemberRows(rows: FlatMemberRow[]) {
  return rows.map(mapFlatMemberRow);
}

export function mapCircleMemberRow(row: CircleMemberRow): FamilyMember | null {
  const user = Array.isArray(row.users) ? row.users[0] : row.users;
  if (!user) return null;

  return mapFlatMemberRow(user);
}

export function mapCircleMemberRows(rows: CircleMemberRow[]) {
  return rows.flatMap((row) => {
    const member = mapCircleMemberRow(row);
    return member ? [member] : [];
  });
}

export function mapRecipientRow(
  row: CareRecipientRow,
  fallback: {
    careProfile?: CareProfile;
    relationship?: string;
    country?: string;
    phone?: string;
  }
): CareRecipient {
  return {
    id: row.id,
    name: row.name,
    age: row.age,
    context: row.context,
    address: row.address,
    careCircleId: row.care_circle_id,
    relationship: row.relationship ?? fallback.relationship,
    country: row.country ?? fallback.country,
    phone: row.phone ?? fallback.phone,
    careProfile: hasCareProfile(row.care_profile) ? row.care_profile : fallback.careProfile
  };
}

export function mapTimelineRow(row: {
  id: string;
  type: TimelineItem["type"];
  title: string;
  description: string;
  author_id: string;
  timestamp: string;
  linked_task_ids?: string[];
  linked_record_id?: string;
  severity?: TimelineItem["severity"];
}): TimelineItem {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    description: row.description,
    authorId: row.author_id,
    timestamp: row.timestamp,
    linkedTaskIds: row.linked_task_ids,
    linkedRecordId: row.linked_record_id,
    severity: row.severity
  };
}

export function mapTaskRow(row: {
  id: string;
  title: string;
  category: Task["category"];
  assignee_id?: string;
  due_date: string;
  status: Task["status"];
  priority: Task["priority"];
  linked_record_id?: string;
  linked_timeline_id?: string;
  notes?: string;
}): Task {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    assigneeId: row.assignee_id,
    dueDate: row.due_date,
    status: row.status,
    priority: row.priority,
    linkedRecordId: row.linked_record_id,
    linkedTimelineId: row.linked_timeline_id,
    notes: row.notes
  };
}

export function mapDocumentRow(row: {
  id: string;
  document_type: string;
  title: string;
  summary: string;
  uploaded_by_id: string;
  uploaded_at: string;
  storage_path?: string;
  important_dates?: string[];
  institutions?: string[];
  care_items?: string[];
}): DocumentRecord {
  return {
    id: row.id,
    documentType: row.document_type,
    title: row.title,
    summary: row.summary,
    uploadedById: row.uploaded_by_id,
    uploadedAt: row.uploaded_at,
    storagePath: row.storage_path,
    importantDates: row.important_dates ?? [],
    institutions: row.institutions ?? [],
    careItems: row.care_items ?? []
  };
}

export function mapCareSignalRow(row: {
  id: string;
  label: string;
  description: string;
  timestamp: string;
  severity: CareSignal["severity"];
}): CareSignal {
  return {
    id: row.id,
    label: row.label,
    description: row.description,
    timestamp: row.timestamp,
    severity: row.severity
  };
}

export function mapHandoverRow(row: {
  id: string;
  created_at: string;
  range_label: string;
  current_situation: string;
  upcoming_appointments?: string[] | null;
  active_tasks?: string[] | null;
  medication_reminders?: string[] | null;
  unresolved_admin?: string[] | null;
  recent_concerns?: string[] | null;
  who_is_doing_what?: string[] | null;
  suggested_next_actions?: string[] | null;
}): Handover {
  return {
    id: row.id,
    createdAt: row.created_at,
    rangeLabel: row.range_label,
    currentSituation: row.current_situation,
    upcomingAppointments: row.upcoming_appointments ?? [],
    activeTasks: row.active_tasks ?? [],
    medicationReminders: row.medication_reminders ?? [],
    unresolvedAdmin: row.unresolved_admin ?? [],
    recentConcerns: row.recent_concerns ?? [],
    whoIsDoingWhat: row.who_is_doing_what ?? [],
    suggestedNextActions: row.suggested_next_actions ?? []
  };
}
