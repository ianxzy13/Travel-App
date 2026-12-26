// Types describing the Supabase database, in the same shape that
// `npx supabase gen types typescript` produces. Once the Supabase CLI is
// linked you can regenerate this file instead of editing it by hand.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type MemberRole = "owner" | "editor" | "parent" | "helper" | "viewer";
export type Accent = "rose" | "sage";

type Timestamps = { created_at: string; updated_at: string };

export type ProfileRow = Timestamps & {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  /** app language this person chose */
  locale: string | null;
};

export type WeddingRow = Timestamps & {
  id: string;
  partner_a_name: string;
  partner_b_name: string;
  wedding_date: string | null;
  location: string | null;
  currency: string;
  estimated_guests: number | null;
  style_tags: string[];
  accent: Accent;
  created_by: string | null;
  slug: string;
  rsvp_deadline: string | null;
  rsvp_contact: string | null;
  rsvp_ask_song: boolean;
  rsvp_ask_travel: boolean;
  rsvp_notify_email: boolean;
  budget_total: number | null;
  secondary_currency: string | null;
  exchange_rate: number | null;
  destination_airport: string | null;
  reminders_checked_on: string | null;
  /** languages the wedding is shown in; the first is the main one */
  languages: string[];
  /** IANA time zone of the venue, e.g. "Europe/Ljubljana" */
  time_zone: string | null;
  translations: Translations;
  guest_countries: string[];
  find_seat_enabled: boolean;
  photos_enabled: boolean;
  /** the couple's RSVP page: cover photo (storage path) and their own texts */
  rsvp_cover_path: string | null;
  rsvp_welcome: string | null;
  rsvp_thanks: string | null;
  rsvp_sorry: string | null;
  anonymised_at: string | null;
};

/** Per-language versions of texts: { "sl": { "name": "Poroka" } } */
export type Translations = Record<string, Record<string, unknown>>;

export type WeddingMemberRow = Timestamps & {
  id: string;
  wedding_id: string;
  user_id: string;
  role: MemberRole;
  time_zone: string | null;
};

export type WeddingInvitationRow = Timestamps & {
  id: string;
  wedding_id: string;
  email: string;
  role: MemberRole;
  token: string;
  invited_by: string | null;
  accepted_by: string | null;
  accepted_at: string | null;
  expires_at: string;
};

// ---------- Phase 2: guests & events ----------

export type GuestSide = "partner_a" | "partner_b" | "both";
export type AgeGroup = "adult" | "child" | "infant";
export type GuestList = "a" | "b";
export type RelationshipType = "keep_together" | "keep_apart";
export type TagColor = "stone" | "rose" | "sage" | "sky" | "amber" | "violet";

type WeddingScoped = Timestamps & { id: string; wedding_id: string };

export type EventRow = WeddingScoped & {
  name: string;
  event_date: string | null;
  start_time: string | null;
  end_time: string | null;
  venue_name: string | null;
  address: string | null;
  dress_code: string | null;
  description: string | null;
  sort_order: number;
  meal_choice: boolean;
  translations: Translations;
};

export type HouseholdRow = WeddingScoped & {
  name: string;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  region: string | null;
  postal_code: string | null;
  country: string | null;
  country_code: string | null;
  notes: string | null;
  rsvp_code: string;
  rsvp_song_request: string | null;
  rsvp_message: string | null;
  rsvp_responded_at: string | null;
  preferred_language: string | null;
  managed_by: string | null;
};

export type GuestRow = WeddingScoped & {
  household_id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  side: GuestSide;
  age_group: AgeGroup;
  plus_one_allowed: boolean;
  plus_one_of: string | null;
  dietary: string | null;
  accessibility: string | null;
  notes: string | null;
  list: GuestList;
  /** languages this guest speaks */
  languages: string[];
  wants_hotel_room: "yes" | "no" | "elsewhere" | null;
  needs_crib: boolean;
  room_pref_share: string | null;
  room_pref_avoid: string | null;
  /** own arrival / departure at the hotel; null = the hotel's booked dates */
  stay_from: string | null;
  stay_to: string | null;
  dietary_consent: boolean;
  dietary_consent_at: string | null;
  email_unsubscribed: boolean;
};

export type GuestEventInviteRow = WeddingScoped & { guest_id: string; event_id: string };
export type TagRow = WeddingScoped & { name: string; color: TagColor };
export type GuestTagRow = WeddingScoped & { guest_id: string; tag_id: string };
export type GuestRelationshipRow = WeddingScoped & {
  guest_a: string;
  guest_b: string;
  type: RelationshipType;
  note: string | null;
};

// ---------- Phase 3: RSVP ----------

export type RsvpStatus = "attending" | "declined";
export type EmailKind = "invitation" | "reminder";
export type EmailStatus = "sent" | "delivered" | "opened" | "bounced" | "complained" | "failed";

export type MealOptionRow = WeddingScoped & {
  name: string;
  description: string | null;
  sort_order: number;
  translations: Translations;
};

export type RsvpResponseRow = WeddingScoped & {
  guest_id: string;
  event_id: string;
  status: RsvpStatus;
  meal_option_id: string | null;
  responded_by: "guest" | "couple";
  responded_at: string;
};

export type EmailSendRow = WeddingScoped & {
  household_id: string;
  kind: EmailKind;
  to_emails: string[];
  resend_id: string | null;
  status: EmailStatus;
  error: string | null;
  sent_by: string | null;
  delivered_at: string | null;
  opened_at: string | null;
};

export type SmsSendRow = WeddingScoped & {
  household_id: string;
  kind: EmailKind;
  to_phone: string;
  twilio_sid: string | null;
  status: "sent" | "delivered" | "failed";
  error: string | null;
  sent_by: string | null;
};

export type NotificationRow = WeddingScoped & {
  user_id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  dedupe_key: string | null;
  /** what it's about ({ kind, ...values }), shown in the reader's language */
  data: Json | null;
};

// ---------- Phase 4: seating ----------

export type SeatingLayoutRow = WeddingScoped & {
  event_id: string;
  room_width: number;
  room_height: number;
  name: string;
  is_active: boolean;
};

export type SeatingObjectRow = Timestamps & {
  id: string;
  wedding_id: string;
  layout_id: string;
  kind: import("@/lib/seating/types").SeatingKind;
  label: string | null;
  number: number | null;
  x: number;
  y: number;
  rotation: number;
  width: number;
  height: number;
  seat_count: number;
  ends: boolean;
};

export type SeatAssignmentRow = Timestamps & {
  layout_id: string;
  guest_id: string;
  wedding_id: string;
  object_id: string;
  seat_index: number;
};

// ---------- Phase 5: budget & vendors ----------
// (numeric columns: Supabase may return them as strings; convert with Number())

export type VendorStatus = "researching" | "contacted" | "quoted" | "booked" | "rejected";

export type BudgetCategoryRow = WeddingScoped & {
  name: string;
  allocated: number;
  sort_order: number;
};

export type VendorRow = WeddingScoped & {
  name: string;
  category_id: string | null;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  address: string | null;
  quote: number | null;
  status: VendorStatus;
  notes: string | null;
  contract_path: string | null;
  contract_name: string | null;
};

export type ExpenseRow = WeddingScoped & {
  category_id: string;
  vendor_id: string | null;
  name: string;
  estimated: number;
  actual: number | null;
  notes: string | null;
  receipt_path: string | null;
  receipt_name: string | null;
};

export type PaymentRow = WeddingScoped & {
  expense_id: string;
  amount: number;
  due_date: string | null;
  paid: boolean;
  paid_on: string | null;
  note: string | null;
};

// ---------- Phase 6: venues, hotels, travel ----------

export type VenueKind = "ceremony" | "reception" | "both";
export type VenueStatus =
  "researching" | "contacted" | "visited" | "shortlisted" | "booked" | "rejected";
export type VenueAvailability = "unknown" | "available" | "tentative" | "unavailable";
export type HotelStatus =
  | "considering"
  | "contacted"
  | "block_confirmed"
  | "rejected"
  | "rate_requested"
  | "rate_received"
  | "rate_signed";
export type FlightCategory = "guest" | "couple" | "honeymoon";
export type FlightDirection = "arrival" | "departure" | "other";
export type FlightStatus = "considering" | "booked";

export type VenueRow = WeddingScoped & {
  name: string;
  kind: VenueKind;
  status: VenueStatus;
  availability: VenueAvailability;
  address: string | null;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  capacity: number | null;
  price: number | null;
  included: string | null;
  pros: string | null;
  cons: string | null;
  notes: string | null;
  rating: number | null;
  visit_date: string | null;
  photo_paths: string[];
};

export type VenueChecklistRow = WeddingScoped & {
  venue_id: string;
  question: string;
  answer: string | null;
  done: boolean;
  sort_order: number;
};

export type HotelRow = WeddingScoped & {
  name: string;
  status: HotelStatus;
  address: string | null;
  distance: string | null;
  website: string | null;
  booking_url: string | null;
  price_per_night: number | null;
  rooms_held: number | null;
  rooms_booked: number | null;
  discount_code: string | null;
  cutoff_date: string | null;
  show_on_website: boolean;
  for_couple: boolean;
  notes: string | null;
  group_rate_email: string | null;
  group_rate_notes: string | null;
  hold_date: string | null;
  release_date: string | null;
  /** the dates the hotel is booked for (check-in / check-out) */
  booked_from: string | null;
  booked_to: string | null;
  /** how many people the couple puts in one room (for "rooms needed") */
  people_per_room: number | null;
};

export type OutboundClickRow = WeddingScoped & {
  provider: string;
  guest_id: string | null;
  url: string;
  created_at: string;
};

export type FareCacheRow = {
  id: string;
  origin: string;
  destination: string;
  depart_month: string;
  price_eur: number;
  airline: string | null;
  fetched_at: string;
};

export type HotelGuestRow = WeddingScoped & {
  hotel_id: string;
  guest_id: string;
  room: string | null;
  check_in: string | null;
  check_out: string | null;
};

export type BedKind = "double" | "single" | "sofa_bed" | "bunk";
export type BedConfig = { kind: BedKind; count: number };

export type HotelRoomTypeRow = WeddingScoped & {
  hotel_id: string;
  name: string;
  beds: BedConfig[];
  max_guests: number;
  has_crib: boolean;
  accessible: boolean;
  price_per_night: number | null;
  count: number;
  notes: string | null;
  sort_order: number;
};

export type HotelRoomRow = WeddingScoped & {
  hotel_id: string;
  room_type_id: string | null;
  room_number: string;
  name: string | null;
  capacity: number | null;
  floor: string | null;
  is_locked: boolean;
  notes: string | null;
  sort_order: number;
};

export type HotelRoomAssignmentRow = WeddingScoped & {
  room_id: string;
  guest_id: string;
  check_in: string | null;
  check_out: string | null;
  needs_crib: boolean;
};

export type FlightRow = WeddingScoped & {
  category: FlightCategory;
  direction: FlightDirection;
  status: FlightStatus;
  airline: string | null;
  flight_number: string | null;
  from_airport: string | null;
  to_airport: string | null;
  /** local time "YYYY-MM-DDTHH:mm:ss" (no time zone) */
  depart_at: string | null;
  arrive_at: string | null;
  booking_ref: string | null;
  price: number | null;
  baggage: string | null;
  other_travellers: string | null;
  needs_pickup: boolean;
  notes: string | null;
  provider: string | null;
  provider_ref: string | null;
};

export type FlightTravellerRow = Timestamps & {
  flight_id: string;
  guest_id: string;
  wedding_id: string;
};

// ---------- Phase 12: guest travel ----------

export type GuestTravelRow = WeddingScoped & {
  household_id: string;
  arrival_date: string | null;
  arrival_time: string | null;
  arrival_airport: string | null;
  arrival_flight: string | null;
  departure_date: string | null;
  departure_time: string | null;
  departure_airport: string | null;
  departure_flight: string | null;
  staying_at: string | null;
  hotel_id: string | null;
  needs_transfer: boolean;
  transport_notes: string | null;
};

// ---------- Phase 7: inspiration ----------

export type PinStatus = "love" | "maybe";

export type BoardRow = WeddingScoped & {
  name: string;
  description: string | null;
  sort_order: number;
  share_id: string | null;
};

export type PinRow = WeddingScoped & {
  board_id: string;
  image_path: string | null;
  image_url: string | null;
  width: number | null;
  height: number | null;
  title: string | null;
  note: string | null;
  source_url: string | null;
  tags: string[];
  status: PinStatus | null;
  budget_category_id: string | null;
  vendor_id: string | null;
  credit_name: string | null;
  credit_url: string | null;
  unsplash_id: string | null;
  sort_order: number;
  created_by: string | null;
};

export type PinCommentRow = WeddingScoped & { pin_id: string; user_id: string; body: string };
export type PinReactionRow = Timestamps & { pin_id: string; user_id: string; wedding_id: string };
export type PaletteColorRow = WeddingScoped & {
  hex: string;
  source_pin_id: string | null;
  sort_order: number;
};

export type SiteTemplate = "classic" | "modern" | "garden" | "boho" | "beach";
export type SiteSectionKind =
  "home" | "story" | "events" | "travel" | "party" | "rsvp" | "registry" | "faq" | "gallery";
export type HeadingFont =
  "cormorant" | "playfair" | "fraunces" | "josefin" | "inter" | "great-vibes" | "rastellino";
export type BodyFont = "inter" | "lora" | "nunito" | "josefin";

export type WebsiteSettingsRow = Timestamps & {
  wedding_id: string;
  template: SiteTemplate;
  accent_color: string | null;
  heading_font: HeadingFont | null;
  body_font: BodyFont | null;
  hero_path: string | null;
  published: boolean;
  published_at: string | null;
};

export type TaskRow = WeddingScoped & {
  title: string;
  notes: string | null;
  due_date: string | null;
  assignee_id: string | null;
  category: string | null;
  link: string | null;
  suggestion_key: string | null;
  done: boolean;
  done_at: string | null;
  done_by: string | null;
  sort_order: number;
  created_by: string | null;
};

export type TaskCommentRow = {
  id: string;
  task_id: string;
  wedding_id: string;
  author_id: string;
  body: string;
  mentions: string[];
  created_at: string;
};

export type CommentSubject = "vendor" | "venue" | "guest";

export type CommentRow = {
  id: string;
  wedding_id: string;
  subject_type: CommentSubject;
  subject_id: string;
  author_id: string;
  body: string;
  mentions: string[];
  created_at: string;
};

export type ActivityLogRow = {
  id: string;
  wedding_id: string;
  actor_id: string | null;
  kind: string;
  subject: string | null;
  detail: Json | null;
  created_at: string;
};

// ---------- Phase 15: gifts ----------

export type GuestChecklistItemRow = WeddingScoped & {
  household_id: string;
  item_key: string;
  done: boolean;
  done_at: string | null;
};

export type GiftCategory = "cash" | "registry" | "handmade" | "experience" | "other";

export type GiftRow = WeddingScoped & {
  description: string;
  amount: number | null;
  household_id: string | null;
  from_name: string;
  category: GiftCategory;
  received_on: string | null;
  thank_you_sent: boolean;
  thank_you_sent_on: string | null;
  notes: string | null;
  sort_order: number;
};

// ---------- Prompt D: paperwork ----------

export type PaperworkStatus =
  "not_started" | "requested" | "received" | "apostilled" | "translated" | "submitted";
export type PaperworkPerson = "partner_a" | "partner_b" | "shared";

export type PaperworkItemRow = WeddingScoped & {
  person: PaperworkPerson;
  title: string;
  template_key: string | null;
  status: PaperworkStatus;
  responsible_id: string | null;
  due_date: string | null;
  notes: string | null;
  file_path: string | null;
  issue_date: string | null;
  max_age_months: number | null;
  sort_order: number;
};

// ---------- Save the Date ----------

export type StdTemplateEnum = "elegant" | "modern" | "playful";

export type SaveTheDateRow = {
  id: string;
  wedding_id: string;
  media_path: string | null;
  media_type: "image" | "video" | null;
  template: StdTemplateEnum;
  headline: string;
  subline: string | null;
  message: string | null;
  token: string;
  show_date: boolean;
  show_location: boolean;
  show_countdown: boolean;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export type StdSendMethod = "email" | "sms" | "whatsapp" | "manual";
export type StdSendStatus =
  "not_sent" | "queued" | "sent" | "delivered" | "opened" | "failed" | "opted_out";

export type StdSendRow = {
  id: string;
  wedding_id: string;
  save_the_date_id: string;
  household_id: string;
  token: string;
  method: StdSendMethod | null;
  method_override: boolean;
  status: StdSendStatus;
  to_address: string | null;
  resend_id: string | null;
  error: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  opened_at: string | null;
  created_at: string;
  updated_at: string;
};

export type WeddingPhotoRow = {
  id: string;
  wedding_id: string;
  uploader_name: string;
  file_path: string;
  caption: string | null;
  width: number | null;
  height: number | null;
  created_at: string;
};

export type ScheduleItemRow = WeddingScoped & {
  day: string | null;
  start_time: string;
  duration_min: number | null;
  title: string;
  location: string | null;
  owner: string | null;
  notes: string | null;
  vendor_id: string | null;
  event_id: string | null;
};

export type WebsiteSectionRow = WeddingScoped & {
  kind: SiteSectionKind;
  sort_order: number;
  visible: boolean;
  content: Json;
  translations: Translations;
};

/** Left from the old Music page; only "delete my data" still clears it. */
export type MusicSuggestionRow = {
  id: string;
  wedding_id: string;
  household_id: string | null;
  guest_name: string | null;
  title: string;
  artist: string;
  status: string;
  created_at: string;
};

// ---------- Playlist ----------

export type PlaylistPriority = "must" | "nice" | "no";

export type PlaylistCategoryRow = {
  id: string;
  wedding_id: string;
  name: string;
  sort_order: number;
  created_at: string;
};

export type PlaylistSongRow = WeddingScoped & {
  category_id: string;
  title: string;
  artist: string;
  priority: PlaylistPriority;
};

// ---------- Reminders ----------

/** The couple's reminder page; null texts = the standard ones. */
export type WeddingReminderRow = Timestamps & {
  wedding_id: string;
  image_path: string | null;
  title: string | null;
  message: string | null;
  closing: string | null;
  translations: Translations;
};

export type PlanName = "free" | "plus" | "pro";
export type SubscriptionRow = Timestamps & {
  id: string;
  user_id: string;
  wedding_id: string | null;
  product: "plus" | "pro";
  kind: "recurring" | "one_time";
  provider: "paddle" | "apple" | "manual";
  provider_id: string;
  provider_customer_id: string | null;
  status: string;
  valid_until: string | null;
  cancel_at: string | null;
};
export type PlanOverrideRow = {
  wedding_id: string;
  plan: "plus" | "pro";
  note: string | null;
  created_at: string;
};

// Helper: columns with DB defaults become optional on insert.
type InsertOf<Row, Required extends keyof Row> = Pick<Row, Required> & Partial<Omit<Row, Required>>;

// Helper for tables we don't join through the API.
type Table<Row, Required extends keyof Row> = {
  Row: Row;
  Insert: InsertOf<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: InsertOf<ProfileRow, "id">;
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
      weddings: {
        Row: WeddingRow;
        Insert: InsertOf<WeddingRow, "partner_a_name" | "partner_b_name">;
        Update: Partial<WeddingRow>;
        Relationships: [];
      };
      wedding_members: {
        Row: WeddingMemberRow;
        Insert: InsertOf<WeddingMemberRow, "wedding_id" | "user_id">;
        Update: Partial<WeddingMemberRow>;
        Relationships: [
          {
            foreignKeyName: "wedding_members_wedding_id_fkey";
            columns: ["wedding_id"];
            isOneToOne: false;
            referencedRelation: "weddings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "wedding_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      wedding_invitations: {
        Row: WeddingInvitationRow;
        Insert: InsertOf<WeddingInvitationRow, "wedding_id" | "email">;
        Update: Partial<WeddingInvitationRow>;
        Relationships: [];
      };
      events: Table<EventRow, "wedding_id" | "name">;
      households: Table<HouseholdRow, "wedding_id" | "name">;
      guests: Table<GuestRow, "wedding_id" | "household_id">;
      guest_event_invites: Table<GuestEventInviteRow, "wedding_id" | "guest_id" | "event_id">;
      tags: Table<TagRow, "wedding_id" | "name">;
      guest_tags: Table<GuestTagRow, "wedding_id" | "guest_id" | "tag_id">;
      meal_options: Table<MealOptionRow, "wedding_id" | "name">;
      rsvp_responses: Table<RsvpResponseRow, "wedding_id" | "guest_id" | "event_id" | "status">;
      email_sends: Table<EmailSendRow, "wedding_id" | "household_id" | "kind" | "to_emails">;
      sms_sends: Table<SmsSendRow, "wedding_id" | "household_id" | "kind" | "to_phone">;
      notifications: Table<NotificationRow, "wedding_id" | "user_id" | "type" | "title">;
      seating_layouts: Table<SeatingLayoutRow, "wedding_id" | "event_id">;
      seating_objects: Table<
        SeatingObjectRow,
        "id" | "wedding_id" | "layout_id" | "kind" | "width" | "height"
      >;
      seat_assignments: Table<
        SeatAssignmentRow,
        "layout_id" | "guest_id" | "wedding_id" | "object_id" | "seat_index"
      >;
      budget_categories: Table<BudgetCategoryRow, "wedding_id" | "name">;
      vendors: Table<VendorRow, "wedding_id" | "name">;
      expenses: Table<ExpenseRow, "wedding_id" | "category_id" | "name">;
      payments: Table<PaymentRow, "wedding_id" | "expense_id" | "amount">;
      venues: Table<VenueRow, "wedding_id" | "name">;
      venue_checklist_items: Table<VenueChecklistRow, "wedding_id" | "venue_id" | "question">;
      hotels: Table<HotelRow, "wedding_id" | "name">;
      hotel_guest_assignments: Table<HotelGuestRow, "wedding_id" | "hotel_id" | "guest_id">;
      hotel_room_types: Table<HotelRoomTypeRow, "wedding_id" | "hotel_id" | "name">;
      hotel_rooms: Table<HotelRoomRow, "wedding_id" | "hotel_id" | "room_number">;
      hotel_room_assignments: Table<HotelRoomAssignmentRow, "wedding_id" | "room_id" | "guest_id">;
      flights: Table<FlightRow, "wedding_id">;
      flight_travellers: Table<FlightTravellerRow, "flight_id" | "guest_id" | "wedding_id">;
      guest_travel: Table<GuestTravelRow, "wedding_id" | "household_id">;
      guest_checklist_items: Table<
        GuestChecklistItemRow,
        "wedding_id" | "household_id" | "item_key"
      >;
      boards: Table<BoardRow, "wedding_id" | "name">;
      pins: Table<PinRow, "wedding_id" | "board_id">;
      pin_comments: Table<PinCommentRow, "wedding_id" | "pin_id" | "user_id" | "body">;
      pin_reactions: Table<PinReactionRow, "pin_id" | "user_id" | "wedding_id">;
      palette_colors: Table<PaletteColorRow, "wedding_id" | "hex">;
      website_settings: Table<WebsiteSettingsRow, "wedding_id">;
      website_sections: Table<WebsiteSectionRow, "wedding_id" | "kind">;
      tasks: Table<TaskRow, "wedding_id" | "title">;
      subscriptions: Table<
        SubscriptionRow,
        "user_id" | "product" | "kind" | "provider_id" | "status"
      >;
      plan_overrides: Table<PlanOverrideRow, "wedding_id" | "plan">;
      task_comments: Table<TaskCommentRow, "task_id" | "wedding_id" | "author_id" | "body">;
      comments: Table<
        CommentRow,
        "wedding_id" | "subject_type" | "subject_id" | "author_id" | "body"
      >;
      activity_log: Table<ActivityLogRow, "wedding_id" | "kind">;
      gifts: Table<GiftRow, "wedding_id" | "description" | "from_name">;
      schedule_items: Table<ScheduleItemRow, "wedding_id" | "start_time" | "title">;
      music_suggestions: Table<MusicSuggestionRow, "wedding_id" | "title">;
      playlist_categories: Table<PlaylistCategoryRow, "wedding_id" | "name">;
      playlist_songs: Table<PlaylistSongRow, "wedding_id" | "category_id" | "title">;
      wedding_reminders: Table<WeddingReminderRow, "wedding_id">;
      paperwork_items: Table<PaperworkItemRow, "wedding_id" | "person" | "title">;
      wedding_photos: Table<WeddingPhotoRow, "wedding_id" | "uploader_name" | "file_path">;
      save_the_dates: Table<SaveTheDateRow, "wedding_id">;
      save_the_date_sends: Table<StdSendRow, "wedding_id" | "save_the_date_id" | "household_id">;
      guest_relationships: Table<
        GuestRelationshipRow,
        "wedding_id" | "guest_a" | "guest_b" | "type"
      >;
      outbound_clicks: Table<OutboundClickRow, "wedding_id" | "provider" | "url">;
      fare_cache: Table<FareCacheRow, "origin" | "destination" | "depart_month" | "price_eur">;
    };
    Views: { [_ in never]: never };
    Functions: {
      wedding_plan: {
        Args: { wid: string };
        Returns: PlanName;
      };
      site_shows_branding: { Args: { p_slug: string }; Returns: boolean };
      user_has_pro: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      find_seat: {
        Args: { p_slug: string; p_name: string };
        Returns: Json | null;
      };
      create_wedding: {
        Args: {
          p_partner_a_name: string;
          p_partner_b_name: string;
          p_wedding_date: string | null;
          p_location: string | null;
          p_currency: string;
          p_estimated_guests: number | null;
          p_style_tags: string[];
          p_accent: Accent;
        };
        Returns: string;
      };
      get_invitation: {
        Args: { invite_token: string };
        Returns: {
          wedding_id: string;
          partner_a_name: string;
          partner_b_name: string;
          role: MemberRole;
          status: "pending" | "accepted" | "expired";
        }[];
      };
      accept_invitation: {
        Args: { invite_token: string };
        Returns: string;
      };
      is_wedding_member: { Args: { wid: string }; Returns: boolean };
      can_edit_wedding: { Args: { wid: string }; Returns: boolean };
      is_wedding_owner: { Args: { wid: string }; Returns: boolean };
      delete_empty_households: { Args: { wid: string }; Returns: undefined };
      get_rsvp: { Args: { p_code: string }; Returns: Json };
      submit_rsvp: {
        Args: { p_code: string; p_payload: Json; p_as_couple?: boolean };
        Returns: Json;
      };
      get_wedding_public: { Args: { p_slug: string }; Returns: Json };
      find_rsvp_code: { Args: { p_slug: string; p_name: string }; Returns: string | null };
      get_shared_board: { Args: { p_share_id: string }; Returns: Json };
      get_public_site: { Args: { p_slug: string; p_token?: string | null }; Returns: Json };
      unlock_site: { Args: { p_slug: string; p_password: string }; Returns: string | null };
      set_site_password: {
        Args: { p_wedding_id: string; p_password: string | null };
        Returns: undefined;
      };
      site_has_password: { Args: { p_wedding_id: string }; Returns: boolean };
      sync_reminders: { Args: { p_wedding_id: string }; Returns: number };
      get_page_languages: { Args: { p_kind: string; p_key: string }; Returns: Json };
      get_reminder: { Args: { p_code?: string; p_slug?: string }; Returns: Json };
      get_rsvp_extras: { Args: { p_code: string }; Returns: Json };
      set_rsvp_language: { Args: { p_code: string; p_language: string }; Returns: undefined };
      apply_seating_changes: { Args: { p_layout_id: string; p_changes: Json }; Returns: undefined };
      record_email_event: {
        Args: { p_resend_id: string; p_event: string; p_at: string };
        Returns: undefined;
      };
      submit_guest_travel: {
        Args: { p_code: string; p_payload: Json };
        Returns: undefined;
      };
      submit_room_preferences: {
        Args: { p_code: string; p_prefs: Json };
        Returns: Json;
      };
      anonymise_wedding_guests: {
        Args: { p_wedding_id: string };
        Returns: undefined;
      };
      toggle_checklist_item: {
        Args: { p_code: string; p_item_key: string; p_done: boolean };
        Returns: Json;
      };
      upload_wedding_photo: {
        Args: {
          p_slug: string;
          p_uploader_name: string;
          p_file_path: string;
          p_caption?: string | null;
          p_width?: number | null;
          p_height?: number | null;
        };
        Returns: string;
      };
      list_wedding_photos: {
        Args: { p_slug: string };
        Returns: Json;
      };
      get_photo_page: {
        Args: { p_slug: string };
        Returns: Json;
      };
      get_save_the_date: {
        Args: { p_token: string };
        Returns: Json;
      };
    };
    Enums: {
      member_role: MemberRole;
      guest_side: GuestSide;
      age_group: AgeGroup;
      guest_list: GuestList;
      relationship_type: RelationshipType;
      rsvp_status: RsvpStatus;
      vendor_status: VendorStatus;
      venue_kind: VenueKind;
      venue_status: VenueStatus;
      venue_availability: VenueAvailability;
      hotel_status: HotelStatus;
      bed_kind: BedKind;
      gift_category: GiftCategory;
      flight_category: FlightCategory;
      flight_direction: FlightDirection;
      flight_status: FlightStatus;
      std_template: StdTemplateEnum;
      pin_status: PinStatus;
      site_template: SiteTemplate;
      site_section: SiteSectionKind;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
