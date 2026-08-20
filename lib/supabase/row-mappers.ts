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

type MemberUserRow = {
  id: string;
  name: string;
  role: string;
  avatar: string;
  phone?: string | null;
  is_default_caregiver?: boolean | null;
  category_preferences?: FamilyMember["categoryPreferences"] | null;
  load_capacity_pct?: number | null;
};

export type CircleMemberRow = {
  users?: MemberUserRow | MemberUserRow[] | null;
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
  return (
    typeof profile === "object" &&
    profile !== null &&
    Array.isArray((profile as CareProfile).sections) &&
    (profile as CareProfile).sections.length > 0
  );
}

export function mapMemberRow(row: CircleMemberRow | MemberUserRow): FamilyMember | null {
  const user = "id" in row ? row : Array.isArray(row.users) ? row.users[0] : row.users;
  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    role: user.role,
    avatar: user.avatar,
    phone: user.phone as string | undefined,
    isDefaultCaregiver: user.is_default_caregiver as boolean | undefined,
    categoryPreferences: user.category_preferences ?? [],
    loadCapacityPct: user.load_capacity_pct ?? 100
  };
}

export function mapMemberRows(rows: CircleMemberRow[]) {
  return rows.flatMap((row) => {
    const member = mapMemberRow(row);
    return member ? [member] : [];
  });
}

export function mapRecipientRow(
  row: CareRecipientRow,
  fallback: {
    careProfile: CareProfile;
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
  linked_task_ids?: string[] | null;
  linked_record_id?: string | null;
  severity?: TimelineItem["severity"] | null;
}): TimelineItem {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    description: row.description,
    authorId: row.author_id,
    timestamp: row.timestamp,
    linkedTaskIds: row.linked_task_ids as string[] | undefined,
    linkedRecordId: row.linked_record_id as string | undefined,
    severity: row.severity as TimelineItem["severity"]
  };
}

export function mapTaskRow(row: {
  id: string;
  title: string;
  category: Task["category"];
  assignee_id?: string | null;
  due_date: string;
  status: Task["status"];
  priority: Task["priority"];
  linked_record_id?: string | null;
  linked_timeline_id?: string | null;
  notes?: string | null;
}): Task {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    assigneeId: row.assignee_id as string | undefined,
    dueDate: row.due_date,
    status: row.status,
    priority: row.priority,
    linkedRecordId: row.linked_record_id as string | undefined,
    linkedTimelineId: row.linked_timeline_id as string | undefined,
    notes: row.notes as string | undefined
  };
}

export function mapDocumentRow(row: {
  id: string;
  document_type: string;
  title: string;
  summary: string;
  uploaded_by_id: string;
  uploaded_at: string;
  storage_path?: string | null;
  important_dates?: string[] | null;
  institutions?: string[] | null;
  care_items?: string[] | null;
}): DocumentRecord {
  return {
    id: row.id,
    documentType: row.document_type,
    title: row.title,
    summary: row.summary,
    uploadedById: row.uploaded_by_id,
    uploadedAt: row.uploaded_at,
    storagePath: row.storage_path as string | undefined,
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
