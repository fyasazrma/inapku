-- ============================================================================
-- Extension untuk Exclusion Constraint Anti-Double Booking (wajib paling awal)
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('CUSTOMER', 'RECEPTIONIST', 'ADMIN');

-- CreateEnum
CREATE TYPE "RoomStatus" AS ENUM ('AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "BookingSource" AS ENUM ('ONLINE', 'WALK_IN', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "ReservationStatus" AS ENUM ('PENDING', 'CONFIRMED', 'REJECTED', 'EXPIRED', 'CANCELLED', 'CHECKED_IN', 'CHECKED_OUT', 'NO_SHOW');

-- CreateEnum
CREATE TYPE "PaymentAggregateStatus" AS ENUM ('UNPAID', 'AWAITING_VERIFICATION', 'DP_PAID', 'PAID', 'PARTIALLY_REFUNDED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "PaymentTransactionType" AS ENUM ('DP', 'FINAL_SETTLEMENT', 'REFUND');

-- CreateEnum
CREATE TYPE "PaymentVerificationStatus" AS ENUM ('PENDING_VERIFICATION', 'PENDING_APPROVAL', 'VERIFIED', 'REJECTED', 'VOID');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'QRIS');

-- CreateEnum
CREATE TYPE "CancellationSource" AS ENUM ('CUSTOMER', 'RECEPTIONIST_ADMIN');

-- CreateEnum
CREATE TYPE "AuditActorType" AS ENUM ('USER', 'SYSTEM');

-- CreateEnum
CREATE TYPE "AuditEntityType" AS ENUM ('RESERVATION', 'PAYMENT', 'ROOM', 'ROOM_TYPE', 'USER', 'PROPERTY_SETTING');

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT,
    "role" "Role" NOT NULL DEFAULT 'CUSTOMER',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_types" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price_per_night" DECIMAL(12,0) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "room_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_images" (
    "id" SERIAL NOT NULL,
    "room_type_id" INTEGER NOT NULL,
    "image_url" TEXT NOT NULL,
    "alt_text" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "room_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rooms" (
    "id" SERIAL NOT NULL,
    "room_type_id" INTEGER NOT NULL,
    "room_number" TEXT NOT NULL,
    "status" "RoomStatus" NOT NULL DEFAULT 'AVAILABLE',
    "maintenance_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rooms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facilities" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "facilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_type_facilities" (
    "id" SERIAL NOT NULL,
    "room_type_id" INTEGER NOT NULL,
    "facility_id" INTEGER NOT NULL,

    CONSTRAINT "room_type_facilities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservations" (
    "id" SERIAL NOT NULL,
    "reservation_code" TEXT NOT NULL,
    "user_id" INTEGER,
    "created_by" INTEGER NOT NULL,
    "booking_source" "BookingSource" NOT NULL,
    "room_type_id" INTEGER NOT NULL,
    "room_unit_id" INTEGER,
    "confirmed_by" INTEGER,
    "confirmed_at" TIMESTAMP(3),
    "rejected_by" INTEGER,
    "rejected_at" TIMESTAMP(3),
    "rejection_reason" TEXT,
    "guest_name" TEXT NOT NULL,
    "guest_phone" TEXT NOT NULL,
    "guest_email" TEXT,
    "check_in_date" DATE NOT NULL,
    "check_out_date" DATE NOT NULL,
    "guest_count" INTEGER NOT NULL,
    "price_per_night_snapshot" DECIMAL(12,0) NOT NULL,
    "total_price" DECIMAL(12,0) NOT NULL,
    "dp_amount_snapshot" DECIMAL(12,0) NOT NULL,
    "remaining_amount_snapshot" DECIMAL(12,0) NOT NULL,
    "status" "ReservationStatus" NOT NULL DEFAULT 'PENDING',
    "payment_status" "PaymentAggregateStatus" NOT NULL DEFAULT 'UNPAID',
    "dp_due_at" TIMESTAMP(3),
    "verification_hold_started_at" TIMESTAMP(3),
    "arrival_deadline_at" TIMESTAMP(3),
    "deadline_extended_by" INTEGER,
    "deadline_extended_at" TIMESTAMP(3),
    "deadline_extension_reason" TEXT,
    "checked_in_at" TIMESTAMP(3),
    "checked_in_by" INTEGER,
    "checked_out_at" TIMESTAMP(3),
    "checked_out_by" INTEGER,
    "cancellation_source" "CancellationSource",
    "cancelled_at" TIMESTAMP(3),
    "cancelled_by" INTEGER,
    "cancellation_reason" TEXT,
    "needs_payment_reconciliation" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reservations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" SERIAL NOT NULL,
    "reservation_id" INTEGER NOT NULL,
    "transaction_type" "PaymentTransactionType" NOT NULL,
    "verification_status" "PaymentVerificationStatus" NOT NULL,
    "amount" DECIMAL(12,0) NOT NULL,
    "payment_method" "PaymentMethod",
    "reference_number" TEXT,
    "proof_image_url" TEXT,
    "submitted_at" TIMESTAMP(3),
    "requested_by" INTEGER,
    "verified_by" INTEGER,
    "verified_at" TIMESTAMP(3),
    "approved_by" INTEGER,
    "approved_at" TIMESTAMP(3),
    "recorded_by" INTEGER,
    "paid_at" TIMESTAMP(3),
    "voided_by" INTEGER,
    "voided_at" TIMESTAMP(3),
    "rejection_reason" TEXT,
    "refund_reason" TEXT,
    "void_reason" TEXT,
    "idempotency_key" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservation_status_histories" (
    "id" SERIAL NOT NULL,
    "reservation_id" INTEGER NOT NULL,
    "actor_type" "AuditActorType" NOT NULL,
    "changed_by" INTEGER,
    "old_status" "ReservationStatus",
    "new_status" "ReservationStatus" NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reservation_status_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "reservation_id" INTEGER,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "property_settings" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updated_by" INTEGER,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "property_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" SERIAL NOT NULL,
    "actor_type" "AuditActorType" NOT NULL,
    "actor_user_id" INTEGER,
    "entity_type" "AuditEntityType" NOT NULL,
    "entity_id" TEXT NOT NULL,
    "reservation_id" INTEGER,
    "payment_id" INTEGER,
    "room_unit_id" INTEGER,
    "action" TEXT NOT NULL,
    "old_values" JSONB,
    "new_values" JSONB,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");

-- CreateIndex
CREATE INDEX "sessions_expires_at_idx" ON "sessions"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "room_types_name_key" ON "room_types"("name");

-- CreateIndex
CREATE INDEX "room_images_room_type_id_sort_order_idx" ON "room_images"("room_type_id", "sort_order");

-- CreateIndex
CREATE UNIQUE INDEX "rooms_room_number_key" ON "rooms"("room_number");

-- CreateIndex
CREATE INDEX "rooms_room_type_id_status_idx" ON "rooms"("room_type_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "facilities_name_key" ON "facilities"("name");

-- CreateIndex
CREATE INDEX "room_type_facilities_facility_id_idx" ON "room_type_facilities"("facility_id");

-- CreateIndex
CREATE UNIQUE INDEX "room_type_facilities_room_type_id_facility_id_key" ON "room_type_facilities"("room_type_id", "facility_id");

-- CreateIndex
CREATE UNIQUE INDEX "reservations_reservation_code_key" ON "reservations"("reservation_code");

-- CreateIndex
CREATE INDEX "reservations_room_type_id_check_in_date_check_out_date_stat_idx" ON "reservations"("room_type_id", "check_in_date", "check_out_date", "status");

-- CreateIndex
CREATE INDEX "reservations_room_unit_id_check_in_date_check_out_date_stat_idx" ON "reservations"("room_unit_id", "check_in_date", "check_out_date", "status");

-- CreateIndex
CREATE INDEX "reservations_status_payment_status_dp_due_at_idx" ON "reservations"("status", "payment_status", "dp_due_at");

-- CreateIndex
CREATE INDEX "reservations_status_arrival_deadline_at_idx" ON "reservations"("status", "arrival_deadline_at");

-- CreateIndex
CREATE INDEX "reservations_booking_source_created_at_idx" ON "reservations"("booking_source", "created_at");

-- CreateIndex
CREATE INDEX "reservations_user_id_created_at_idx" ON "reservations"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "reservations_created_by_idx" ON "reservations"("created_by");

-- CreateIndex
CREATE UNIQUE INDEX "payments_idempotency_key_key" ON "payments"("idempotency_key");

-- CreateIndex
CREATE INDEX "payments_reservation_id_transaction_type_verification_statu_idx" ON "payments"("reservation_id", "transaction_type", "verification_status");

-- CreateIndex
CREATE INDEX "payments_verification_status_created_at_idx" ON "payments"("verification_status", "created_at");

-- CreateIndex
CREATE INDEX "reservation_status_histories_reservation_id_created_at_idx" ON "reservation_status_histories"("reservation_id", "created_at");

-- CreateIndex
CREATE INDEX "notifications_user_id_is_read_created_at_idx" ON "notifications"("user_id", "is_read", "created_at");

-- CreateIndex
CREATE INDEX "notifications_reservation_id_idx" ON "notifications"("reservation_id");

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_reservation_id_idx" ON "audit_logs"("reservation_id");

-- CreateIndex
CREATE INDEX "audit_logs_payment_id_idx" ON "audit_logs"("payment_id");

-- CreateIndex
CREATE INDEX "audit_logs_room_unit_id_idx" ON "audit_logs"("room_unit_id");

-- CreateIndex
CREATE INDEX "audit_logs_actor_user_id_created_at_idx" ON "audit_logs"("actor_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_images" ADD CONSTRAINT "room_images_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "room_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rooms" ADD CONSTRAINT "rooms_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "room_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_type_facilities" ADD CONSTRAINT "room_type_facilities_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "room_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_type_facilities" ADD CONSTRAINT "room_type_facilities_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_room_type_id_fkey" FOREIGN KEY ("room_type_id") REFERENCES "room_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_room_unit_id_fkey" FOREIGN KEY ("room_unit_id") REFERENCES "rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_confirmed_by_fkey" FOREIGN KEY ("confirmed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_rejected_by_fkey" FOREIGN KEY ("rejected_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_deadline_extended_by_fkey" FOREIGN KEY ("deadline_extended_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_checked_in_by_fkey" FOREIGN KEY ("checked_in_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_checked_out_by_fkey" FOREIGN KEY ("checked_out_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservations" ADD CONSTRAINT "reservations_cancelled_by_fkey" FOREIGN KEY ("cancelled_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_reservation_id_fkey" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_requested_by_fkey" FOREIGN KEY ("requested_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_approved_by_fkey" FOREIGN KEY ("approved_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_recorded_by_fkey" FOREIGN KEY ("recorded_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_voided_by_fkey" FOREIGN KEY ("voided_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservation_status_histories" ADD CONSTRAINT "reservation_status_histories_reservation_id_fkey" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservation_status_histories" ADD CONSTRAINT "reservation_status_histories_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_reservation_id_fkey" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "property_settings" ADD CONSTRAINT "property_settings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_reservation_id_fkey" FOREIGN KEY ("reservation_id") REFERENCES "reservations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_room_unit_id_fkey" FOREIGN KEY ("room_unit_id") REFERENCES "rooms"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================================
-- CUSTOM SQL INTEGRITY CONSTRAINTS, INDEXES, COMPOSITE FK, & 6 FINAL TRIGGERS
-- ============================================================================

-- 1. CHECK Constraints pada `reservations`
ALTER TABLE "reservations"
  ADD CONSTRAINT "chk_reservations_dates"
    CHECK ("check_out_date" > "check_in_date"),
  ADD CONSTRAINT "chk_reservations_guest_count"
    CHECK ("guest_count" > 0),
  ADD CONSTRAINT "chk_reservations_price_snapshots"
    CHECK (
      "price_per_night_snapshot" > 0
      AND "total_price" > 0
      AND "dp_amount_snapshot" > 0
      AND "remaining_amount_snapshot" > 0
      AND "dp_amount_snapshot" + "remaining_amount_snapshot" = "total_price"
    ),
  ADD CONSTRAINT "chk_reservations_booking_source_rules"
    CHECK (
      ("booking_source" = 'ONLINE'   AND "user_id" IS NOT NULL AND "dp_due_at" IS NOT NULL)
      OR ("booking_source" = 'WHATSAPP' AND "dp_due_at" IS NOT NULL)
      OR ("booking_source" = 'WALK_IN'  AND "dp_due_at" IS NULL)
    ),
  ADD CONSTRAINT "chk_reservations_room_unit_by_status"
    CHECK (
      ("status" NOT IN ('PENDING', 'REJECTED', 'EXPIRED') OR "room_unit_id" IS NULL)
      AND ("status" NOT IN ('CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT') OR "room_unit_id" IS NOT NULL)
    ),
  ADD CONSTRAINT "chk_reservations_rejection_audit"
    CHECK (
      "status" <> 'REJECTED'
      OR ("rejected_by" IS NOT NULL AND "rejected_at" IS NOT NULL AND "rejection_reason" IS NOT NULL)
    ),
  ADD CONSTRAINT "chk_reservations_cancellation_audit"
    CHECK (
      "status" <> 'CANCELLED'
      OR ("cancellation_source" IS NOT NULL AND "cancelled_by" IS NOT NULL AND "cancelled_at" IS NOT NULL AND "cancellation_reason" IS NOT NULL)
    );

-- 2. CHECK Constraints pada `payments`
ALTER TABLE "payments"
  ADD CONSTRAINT "chk_payments_amount_positive"
    CHECK ("amount" > 0),
  ADD CONSTRAINT "chk_payments_valid_type_status"
    CHECK (
      ("transaction_type" = 'DP' AND "verification_status" IN ('PENDING_VERIFICATION', 'VERIFIED', 'REJECTED', 'VOID'))
      OR ("transaction_type" = 'FINAL_SETTLEMENT' AND "verification_status" IN ('VERIFIED', 'VOID'))
      OR ("transaction_type" = 'REFUND' AND "verification_status" IN ('PENDING_APPROVAL', 'VERIFIED', 'REJECTED', 'VOID'))
    ),
  ADD CONSTRAINT "chk_payments_method_required"
    CHECK (
      ("transaction_type" IN ('DP', 'FINAL_SETTLEMENT') AND "payment_method" IS NOT NULL)
      OR ("transaction_type" = 'REFUND' AND "verification_status" = 'VERIFIED' AND "payment_method" IS NOT NULL)
      OR ("transaction_type" = 'REFUND' AND "verification_status" <> 'VERIFIED')
    ),
  ADD CONSTRAINT "chk_payments_actor_and_reason_integrity"
    CHECK (
      ("transaction_type" <> 'DP' OR "verification_status" <> 'PENDING_VERIFICATION'
        OR "submitted_at" IS NOT NULL)
      AND ("transaction_type" <> 'DP' OR "verification_status" <> 'VERIFIED'
        OR ("verified_by" IS NOT NULL AND "verified_at" IS NOT NULL))
      AND ("transaction_type" <> 'DP' OR "verification_status" <> 'REJECTED'
        OR ("rejection_reason" IS NOT NULL AND (("verified_by" IS NULL) = ("verified_at" IS NULL))))
      AND ("transaction_type" <> 'FINAL_SETTLEMENT' OR "verification_status" <> 'VERIFIED'
        OR ("recorded_by" IS NOT NULL AND "paid_at" IS NOT NULL))
      AND ("transaction_type" <> 'REFUND'
        OR ("requested_by" IS NOT NULL AND "refund_reason" IS NOT NULL))
      AND ("transaction_type" <> 'REFUND' OR "verification_status" <> 'VERIFIED'
        OR ("approved_by" IS NOT NULL AND "approved_at" IS NOT NULL AND "paid_at" IS NOT NULL))
      AND ("transaction_type" <> 'REFUND' OR "verification_status" <> 'REJECTED'
        OR ("approved_by" IS NOT NULL AND "approved_at" IS NOT NULL AND "rejection_reason" IS NOT NULL))
      AND ("verification_status" <> 'VOID'
        OR ("void_reason" IS NOT NULL AND "voided_by" IS NOT NULL AND "voided_at" IS NOT NULL))
    );

-- 3. Partial Unique Indexes pada `payments`
CREATE UNIQUE INDEX "uq_payments_dp_verified"
  ON "payments" ("reservation_id")
  WHERE "transaction_type" = 'DP' AND "verification_status" = 'VERIFIED';

CREATE UNIQUE INDEX "uq_payments_dp_pending"
  ON "payments" ("reservation_id")
  WHERE "transaction_type" = 'DP' AND "verification_status" = 'PENDING_VERIFICATION';

CREATE UNIQUE INDEX "uq_payments_final_verified"
  ON "payments" ("reservation_id")
  WHERE "transaction_type" = 'FINAL_SETTLEMENT' AND "verification_status" = 'VERIFIED';

CREATE UNIQUE INDEX "uq_payments_refund_active"
  ON "payments" ("reservation_id")
  WHERE "transaction_type" = 'REFUND' AND "verification_status" IN ('PENDING_APPROVAL', 'VERIFIED');

-- 4. Exclusion Constraint Anti-Double Booking pada `reservations`
ALTER TABLE "reservations"
  ADD CONSTRAINT "excl_reservations_room_unit_overlap"
  EXCLUDE USING gist (
    "room_unit_id" WITH =,
    daterange("check_in_date", "check_out_date", '[)') WITH &&
  )
  WHERE ("room_unit_id" IS NOT NULL AND "status" IN ('CONFIRMED', 'CHECKED_IN'));

-- 5. Composite Foreign Key Tambahan (ON UPDATE RESTRICT — FR-03)
ALTER TABLE "rooms"
  ADD CONSTRAINT "uq_rooms_id_room_type_id" UNIQUE ("id", "room_type_id");

ALTER TABLE "reservations"
  ADD CONSTRAINT "fk_reservations_room_unit_matches_type"
  FOREIGN KEY ("room_unit_id", "room_type_id")
  REFERENCES "rooms" ("id", "room_type_id")
  MATCH SIMPLE
  ON DELETE RESTRICT
  ON UPDATE RESTRICT;

-- 6. Trigger Final #1: Integritas `reservations` (FR-04, FR-05, FR-10, FR-14, GAP-PAY-STATUS)
CREATE OR REPLACE FUNCTION guard_reservations_integrity()
RETURNS TRIGGER AS $$
DECLARE
  v_room_status         "RoomStatus";
  v_has_dp_verified     BOOLEAN;
  v_has_dp_pending      BOOLEAN;
  v_has_final_verified  BOOLEAN;
  v_has_active_refund   BOOLEAN;
  v_total_paid          NUMERIC(12, 0);
  v_total_refunded      NUMERIC(12, 0);
  v_expected_pay_status "PaymentAggregateStatus";
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Penghapusan baris reservations dilarang demi jejak audit';
  END IF;

  -- INSERT wajib dimulai dari PENDING, UNPAID, dan room_unit_id NULL
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IS DISTINCT FROM 'PENDING'
       OR NEW.payment_status IS DISTINCT FROM 'UNPAID'
       OR NEW.room_unit_id IS NOT NULL THEN
      RAISE EXCEPTION 'Reservasi baru wajib berstatus PENDING, payment_status UNPAID, dan room_unit_id NULL';
    END IF;
    RETURN NEW;
  END IF;

  -- Immutability atribut inti, tanggal, kapasitas, & snapshot harga (FR-05 & FR-14)
  IF NEW.booking_source IS DISTINCT FROM OLD.booking_source
     OR NEW.reservation_code IS DISTINCT FROM OLD.reservation_code
     OR NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.room_type_id IS DISTINCT FROM OLD.room_type_id
     OR NEW.check_in_date IS DISTINCT FROM OLD.check_in_date
     OR NEW.check_out_date IS DISTINCT FROM OLD.check_out_date
     OR NEW.guest_count IS DISTINCT FROM OLD.guest_count
     OR NEW.price_per_night_snapshot IS DISTINCT FROM OLD.price_per_night_snapshot
     OR NEW.total_price IS DISTINCT FROM OLD.total_price
     OR NEW.dp_amount_snapshot IS DISTINCT FROM OLD.dp_amount_snapshot
     OR NEW.remaining_amount_snapshot IS DISTINCT FROM OLD.remaining_amount_snapshot
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Atribut inti reservasi (kanal, kode, pembuat, tipe kamar, tanggal, kapasitas, snapshot harga) bersifat immutable';
  END IF;

  -- Validasi integritas room_unit_id (FR-10; tanpa FOR UPDATE pada rooms agar menjaga urutan lock FR-12)
  IF NEW.room_unit_id IS DISTINCT FROM OLD.room_unit_id THEN
    IF OLD.status = 'PENDING' AND NEW.status = 'PENDING' THEN
      RAISE EXCEPTION 'room_unit_id tidak boleh diubah saat status tetap PENDING tanpa transisi ke CONFIRMED';
    END IF;
    IF OLD.status IN ('CHECKED_IN', 'CHECKED_OUT', 'CANCELLED', 'NO_SHOW', 'REJECTED', 'EXPIRED') THEN
      RAISE EXCEPTION 'room_unit_id tidak dapat diubah pada reservasi berstatus %', OLD.status;
    END IF;
    IF NEW.room_unit_id IS NOT NULL THEN
      SELECT "status" INTO v_room_status
      FROM "rooms"
      WHERE "id" = NEW.room_unit_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Unit kamar % tidak ditemukan', NEW.room_unit_id;
      END IF;
      IF v_room_status IN ('MAINTENANCE', 'INACTIVE') THEN
        RAISE EXCEPTION 'Unit kamar % berstatus % dan tidak boleh ditetapkan', NEW.room_unit_id, v_room_status;
      END IF;
    END IF;
  END IF;

  -- Validasi transisi status reservasi
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF OLD.status IN ('REJECTED', 'EXPIRED', 'CANCELLED', 'NO_SHOW', 'CHECKED_OUT') THEN
      RAISE EXCEPTION 'Status reservasi terminal (%) tidak dapat diubah menjadi %', OLD.status, NEW.status;
    END IF;

    IF OLD.status = 'PENDING' AND NEW.status NOT IN ('CONFIRMED', 'REJECTED', 'EXPIRED', 'CANCELLED') THEN
      RAISE EXCEPTION 'Transisi status reservasi tidak sah: PENDING -> %', NEW.status;
    ELSIF OLD.status = 'CONFIRMED' AND NEW.status NOT IN ('CHECKED_IN', 'CANCELLED', 'NO_SHOW') THEN
      RAISE EXCEPTION 'Transisi status reservasi tidak sah: CONFIRMED -> %', NEW.status;
    ELSIF OLD.status = 'CHECKED_IN' AND NEW.status IS DISTINCT FROM 'CHECKED_OUT' THEN
      RAISE EXCEPTION 'Transisi status reservasi tidak sah: CHECKED_IN -> %', NEW.status;
    END IF;

    IF NEW.status = 'CONFIRMED' THEN
      SELECT EXISTS (
        SELECT 1 FROM "payments"
        WHERE "reservation_id" = NEW.id
          AND "transaction_type" = 'DP'
          AND "verification_status" = 'VERIFIED'
      ) INTO v_has_dp_verified;

      IF NOT v_has_dp_verified THEN
        RAISE EXCEPTION 'Reservasi tidak dapat menjadi CONFIRMED sebelum DP 30%% berstatus VERIFIED';
      END IF;
    END IF;

    IF NEW.status = 'EXPIRED' THEN
      IF OLD.booking_source = 'WALK_IN' OR OLD.dp_due_at IS NULL THEN
        RAISE EXCEPTION 'Reservasi WALK_IN tanpa deadline DP tidak boleh menjadi EXPIRED';
      END IF;

      SELECT EXISTS (
        SELECT 1 FROM "payments"
        WHERE "reservation_id" = NEW.id
          AND "transaction_type" = 'DP'
          AND "verification_status" IN ('PENDING_VERIFICATION', 'VERIFIED')
      ) INTO v_has_dp_pending;

      IF v_has_dp_pending THEN
        RAISE EXCEPTION 'Reservasi tidak boleh EXPIRED saat bukti DP sedang menunggu atau sudah diverifikasi';
      END IF;
    END IF;

    IF NEW.status = 'CHECKED_IN' THEN
      SELECT EXISTS (
        SELECT 1 FROM "payments"
        WHERE "reservation_id" = NEW.id
          AND "transaction_type" = 'FINAL_SETTLEMENT'
          AND "verification_status" = 'VERIFIED'
      ) INTO v_has_final_verified;

      IF NOT v_has_final_verified THEN
        RAISE EXCEPTION 'Check-in ditolak: pelunasan 70%% (FINAL_SETTLEMENT VERIFIED) belum tercatat';
      END IF;
    END IF;

    IF NEW.status IS DISTINCT FROM 'CANCELLED' THEN
      SELECT EXISTS (
        SELECT 1 FROM "payments"
        WHERE "reservation_id" = NEW.id
          AND "transaction_type" = 'REFUND'
          AND "verification_status" IN ('PENDING_APPROVAL', 'VERIFIED')
      ) INTO v_has_active_refund;

      IF v_has_active_refund THEN
        RAISE EXCEPTION 'Status reservasi tidak dapat diubah ke % karena terdapat transaksi REFUND aktif', NEW.status;
      END IF;
    END IF;
  END IF;

  -- Validasi konsistensi payment_status agregat terhadap ledger payments (GAP-PAY-STATUS)
  IF NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
    SELECT COALESCE(SUM("amount"), 0) INTO v_total_paid
    FROM "payments"
    WHERE "reservation_id" = NEW.id
      AND "transaction_type" IN ('DP', 'FINAL_SETTLEMENT')
      AND "verification_status" = 'VERIFIED';

    SELECT COALESCE(SUM("amount"), 0) INTO v_total_refunded
    FROM "payments"
    WHERE "reservation_id" = NEW.id
      AND "transaction_type" = 'REFUND'
      AND "verification_status" = 'VERIFIED';

    IF v_total_refunded > v_total_paid THEN
      RAISE EXCEPTION 'Ketidaksesuaian ledger payments: total refund terverifikasi (%) melebihi total pembayaran terverifikasi (%)',
        v_total_refunded, v_total_paid;
    END IF;

    SELECT EXISTS (
      SELECT 1 FROM "payments"
      WHERE "reservation_id" = NEW.id
        AND "transaction_type" = 'DP'
        AND "verification_status" = 'PENDING_VERIFICATION'
    ) INTO v_has_dp_pending;

    IF v_total_paid = 0 AND NOT v_has_dp_pending THEN
      v_expected_pay_status := 'UNPAID';
    ELSIF v_total_paid = 0 AND v_has_dp_pending THEN
      v_expected_pay_status := 'AWAITING_VERIFICATION';
    ELSIF v_total_paid > 0 AND v_total_refunded = 0 AND v_total_paid < NEW.total_price THEN
      v_expected_pay_status := 'DP_PAID';
    ELSIF v_total_paid >= NEW.total_price AND v_total_refunded = 0 THEN
      v_expected_pay_status := 'PAID';
    ELSIF v_total_paid > 0 AND v_total_refunded > 0 AND v_total_refunded < v_total_paid THEN
      v_expected_pay_status := 'PARTIALLY_REFUNDED';
    ELSE
      v_expected_pay_status := 'REFUNDED';
    END IF;

    IF NEW.payment_status IS DISTINCT FROM v_expected_pay_status THEN
      RAISE EXCEPTION 'payment_status (%) tidak konsisten dengan ledger payments (seharusnya %)',
        NEW.payment_status, v_expected_pay_status;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trg_reservations_guard_integrity"
  BEFORE INSERT OR UPDATE OR DELETE ON "reservations"
  FOR EACH ROW
  EXECUTE FUNCTION guard_reservations_integrity();

-- 7. Trigger Final #2: Integritas Ledger `payments` (FR-01, FR-02, FR-06, FV-01..FV-04)
CREATE OR REPLACE FUNCTION guard_payments_integrity()
RETURNS TRIGGER AS $$
DECLARE
  v_res          RECORD;
  v_dp_paid      NUMERIC(12, 0);
  v_total_paid   NUMERIC(12, 0);
  v_total_refund NUMERIC(12, 0);
  v_has_final    BOOLEAN;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Penghapusan baris payments dilarang; gunakan mekanisme VOID untuk koreksi';
  END IF;

  -- Kunci baris reservasi induk (wajib urutan lock backend: room_types -> rooms -> reservations -> payments)
  SELECT "id", "status", "booking_source", "total_price", "dp_amount_snapshot", "remaining_amount_snapshot"
  INTO v_res
  FROM "reservations"
  WHERE "id" = NEW.reservation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reservasi dengan id % tidak ditemukan', NEW.reservation_id;
  END IF;

  -- Validasi INSERT berdasarkan jenis transaksi & kanal
  IF TG_OP = 'INSERT' THEN
    IF NEW.transaction_type = 'DP' THEN
      IF NEW.amount IS DISTINCT FROM v_res.dp_amount_snapshot THEN
        RAISE EXCEPTION 'Nominal DP (%) harus sama dengan dp_amount_snapshot (%)',
          NEW.amount, v_res.dp_amount_snapshot;
      END IF;

      IF v_res.booking_source = 'WALK_IN' THEN
        IF NEW.verification_status NOT IN ('PENDING_VERIFICATION', 'VERIFIED') THEN
          RAISE EXCEPTION 'INSERT DP WALK_IN tidak boleh langsung berstatus %', NEW.verification_status;
        END IF;
      ELSE
        IF NEW.verification_status IS DISTINCT FROM 'PENDING_VERIFICATION' THEN
          RAISE EXCEPTION 'INSERT DP untuk sumber % wajib dimulai dari PENDING_VERIFICATION (bukan %)',
            v_res.booking_source, NEW.verification_status;
        END IF;
      END IF;

      IF NEW.verification_status = 'PENDING_VERIFICATION' THEN
        IF v_res.status IS DISTINCT FROM 'PENDING' THEN
          RAISE EXCEPTION 'Unggah bukti DP (PENDING_VERIFICATION) hanya diizinkan pada reservasi PENDING (status: %)',
            v_res.status;
        END IF;
        IF NEW.verified_by IS NOT NULL OR NEW.verified_at IS NOT NULL
           OR NEW.approved_by IS NOT NULL OR NEW.approved_at IS NOT NULL
           OR NEW.voided_by IS NOT NULL OR NEW.voided_at IS NOT NULL
           OR NEW.rejection_reason IS NOT NULL OR NEW.void_reason IS NOT NULL
           OR NEW.refund_reason IS NOT NULL THEN
          RAISE EXCEPTION 'INSERT DP PENDING_VERIFICATION tidak boleh berisi kolom keputusan/audit';
        END IF;
      END IF;

    ELSIF NEW.transaction_type = 'FINAL_SETTLEMENT' THEN
      IF NEW.verification_status IS DISTINCT FROM 'VERIFIED' THEN
        RAISE EXCEPTION 'INSERT FINAL_SETTLEMENT hanya boleh berstatus VERIFIED (bukan %)', NEW.verification_status;
      END IF;

    ELSIF NEW.transaction_type = 'REFUND' THEN
      IF NEW.verification_status IS DISTINCT FROM 'PENDING_APPROVAL' THEN
        RAISE EXCEPTION 'INSERT REFUND wajib dimulai dari PENDING_APPROVAL (bukan %)', NEW.verification_status;
      END IF;
      IF NEW.approved_by IS NOT NULL OR NEW.approved_at IS NOT NULL
         OR NEW.verified_by IS NOT NULL OR NEW.verified_at IS NOT NULL
         OR NEW.voided_by IS NOT NULL OR NEW.voided_at IS NOT NULL
         OR NEW.rejection_reason IS NOT NULL OR NEW.void_reason IS NOT NULL
         OR NEW.paid_at IS NOT NULL THEN
        RAISE EXCEPTION 'INSERT REFUND PENDING_APPROVAL tidak boleh berisi kolom persetujuan/penolakan/void/paid_at';
      END IF;
    END IF;
  END IF;

  -- Immutability ketat & column whitelist per transisi pada UPDATE
  IF TG_OP = 'UPDATE' THEN
    IF NEW.reservation_id IS DISTINCT FROM OLD.reservation_id
       OR NEW.transaction_type IS DISTINCT FROM OLD.transaction_type
       OR NEW.amount IS DISTINCT FROM OLD.amount
       OR NEW.idempotency_key IS DISTINCT FROM OLD.idempotency_key
       OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at
       OR NEW.requested_by IS DISTINCT FROM OLD.requested_by
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Kolom inti transaksi pembayaran bersifat immutable dan tidak boleh diubah';
    END IF;

    IF OLD.verification_status IN ('REJECTED', 'VOID') THEN
      RAISE EXCEPTION 'Transaksi berstatus % bersifat final dan tidak boleh diubah', OLD.verification_status;
    END IF;

    IF OLD.verification_status = 'PENDING_VERIFICATION' THEN
      IF NEW.verification_status NOT IN ('VERIFIED', 'REJECTED') THEN
        RAISE EXCEPTION 'Transisi tidak sah dari PENDING_VERIFICATION ke %', NEW.verification_status;
      END IF;
      IF NEW.payment_method IS DISTINCT FROM OLD.payment_method
         OR NEW.reference_number IS DISTINCT FROM OLD.reference_number
         OR NEW.proof_image_url IS DISTINCT FROM OLD.proof_image_url
         OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
         OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
         OR NEW.refund_reason IS DISTINCT FROM OLD.refund_reason
         OR NEW.voided_by IS DISTINCT FROM OLD.voided_by
         OR NEW.voided_at IS DISTINCT FROM OLD.voided_at
         OR NEW.void_reason IS DISTINCT FROM OLD.void_reason THEN
        RAISE EXCEPTION 'Transisi dari PENDING_VERIFICATION tidak boleh mengubah data bukti/metode/referensi pengajuan';
      END IF;
      IF NEW.verification_status = 'VERIFIED'
         AND NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
        RAISE EXCEPTION 'Transisi ke VERIFIED tidak boleh mengisi rejection_reason';
      END IF;
      IF NEW.verification_status = 'REJECTED' AND (
           NEW.recorded_by IS DISTINCT FROM OLD.recorded_by
           OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
         ) THEN
        RAISE EXCEPTION 'Transisi ke REJECTED tidak boleh mengubah recorded_by atau paid_at';
      END IF;

    ELSIF OLD.verification_status = 'PENDING_APPROVAL' THEN
      IF NEW.verification_status NOT IN ('VERIFIED', 'REJECTED') THEN
        RAISE EXCEPTION 'Transisi tidak sah dari PENDING_APPROVAL ke %', NEW.verification_status;
      END IF;
      IF NEW.refund_reason IS DISTINCT FROM OLD.refund_reason
         OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
         OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
         OR NEW.voided_by IS DISTINCT FROM OLD.voided_by
         OR NEW.voided_at IS DISTINCT FROM OLD.voided_at
         OR NEW.void_reason IS DISTINCT FROM OLD.void_reason THEN
        RAISE EXCEPTION 'Transisi dari PENDING_APPROVAL tidak boleh mengubah refund_reason atau kolom non-approval';
      END IF;
      IF NEW.verification_status = 'VERIFIED'
         AND NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
        RAISE EXCEPTION 'Persetujuan REFUND tidak boleh mengisi rejection_reason';
      END IF;
      IF NEW.verification_status = 'REJECTED' AND (
           NEW.payment_method IS DISTINCT FROM OLD.payment_method
           OR NEW.reference_number IS DISTINCT FROM OLD.reference_number
           OR NEW.proof_image_url IS DISTINCT FROM OLD.proof_image_url
           OR NEW.recorded_by IS DISTINCT FROM OLD.recorded_by
           OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
         ) THEN
        RAISE EXCEPTION 'Penolakan REFUND tidak boleh mengubah metode, referensi, bukti, atau paid_at';
      END IF;

    ELSIF OLD.verification_status = 'VERIFIED' THEN
      IF NEW.verification_status IS DISTINCT FROM 'VOID' THEN
        RAISE EXCEPTION 'Transaksi VERIFIED hanya dapat diubah ke VOID (bukan %)', NEW.verification_status;
      END IF;
      IF NEW.payment_method IS DISTINCT FROM OLD.payment_method
         OR NEW.reference_number IS DISTINCT FROM OLD.reference_number
         OR NEW.proof_image_url IS DISTINCT FROM OLD.proof_image_url
         OR NEW.verified_by IS DISTINCT FROM OLD.verified_by
         OR NEW.verified_at IS DISTINCT FROM OLD.verified_at
         OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
         OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
         OR NEW.recorded_by IS DISTINCT FROM OLD.recorded_by
         OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
         OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason
         OR NEW.refund_reason IS DISTINCT FROM OLD.refund_reason
         OR NEW.notes IS DISTINCT FROM OLD.notes THEN
        RAISE EXCEPTION 'VOID hanya boleh mengisi status VOID, voided_by, voided_at, dan void_reason tanpa mengubah data transaksi asli';
      END IF;
    END IF;
  END IF;

  -- Validasi DP VERIFIED terhadap status reservasi
  IF NEW.transaction_type = 'DP' AND NEW.verification_status = 'VERIFIED' THEN
    IF v_res.status IN ('REJECTED', 'EXPIRED', 'CANCELLED', 'NO_SHOW', 'CHECKED_OUT') THEN
      RAISE EXCEPTION 'Tidak dapat memverifikasi DP pada reservasi berstatus %', v_res.status;
    END IF;
  END IF;

  -- Validasi FINAL_SETTLEMENT VERIFIED: wajib ada DP VERIFIED & nominal tepat sisa tagihan
  IF NEW.transaction_type = 'FINAL_SETTLEMENT' AND NEW.verification_status = 'VERIFIED' THEN
    IF v_res.status NOT IN ('CONFIRMED', 'CHECKED_IN') THEN
      RAISE EXCEPTION 'Pelunasan 70%% hanya sah pada reservasi CONFIRMED/CHECKED_IN (status: %)', v_res.status;
    END IF;

    SELECT COALESCE(SUM("amount"), 0) INTO v_dp_paid
    FROM "payments"
    WHERE "reservation_id" = NEW.reservation_id
      AND "transaction_type" = 'DP'
      AND "verification_status" = 'VERIFIED';

    IF v_dp_paid <= 0 OR v_dp_paid IS DISTINCT FROM v_res.dp_amount_snapshot THEN
      RAISE EXCEPTION 'FINAL_SETTLEMENT ditolak: DP VERIFIED sebesar % belum tercatat (saat ini: %)',
        v_res.dp_amount_snapshot, v_dp_paid;
    END IF;

    SELECT COALESCE(SUM("amount"), 0) INTO v_total_paid
    FROM "payments"
    WHERE "reservation_id" = NEW.reservation_id
      AND "transaction_type" IN ('DP', 'FINAL_SETTLEMENT')
      AND "verification_status" = 'VERIFIED'
      AND "id" <> COALESCE(NEW.id, -1);

    IF NEW.amount IS DISTINCT FROM v_res.remaining_amount_snapshot
       OR (v_total_paid + NEW.amount) IS DISTINCT FROM v_res.total_price THEN
      RAISE EXCEPTION 'Nominal FINAL_SETTLEMENT (%) harus tepat sebesar sisa tagihan (%) dan total pembayaran (%) tidak boleh melebihi total_price (%)',
        NEW.amount, v_res.remaining_amount_snapshot, (v_total_paid + NEW.amount), v_res.total_price;
    END IF;
  END IF;

  -- Validasi REFUND: khusus CANCELLED, maks 1 aktif, tepat 100% total_paid
  IF NEW.transaction_type = 'REFUND'
     AND NEW.verification_status IN ('PENDING_APPROVAL', 'VERIFIED') THEN

    IF v_res.status IS DISTINCT FROM 'CANCELLED' THEN
      RAISE EXCEPTION 'Transaksi REFUND hanya diizinkan pada reservasi CANCELLED (status: %)', v_res.status;
    END IF;

    SELECT COALESCE(SUM("amount"), 0) INTO v_total_paid
    FROM "payments"
    WHERE "reservation_id" = NEW.reservation_id
      AND "transaction_type" IN ('DP', 'FINAL_SETTLEMENT')
      AND "verification_status" = 'VERIFIED';

    SELECT COALESCE(SUM("amount"), 0) INTO v_total_refund
    FROM "payments"
    WHERE "reservation_id" = NEW.reservation_id
      AND "transaction_type" = 'REFUND'
      AND "verification_status" IN ('PENDING_APPROVAL', 'VERIFIED')
      AND "id" <> COALESCE(NEW.id, -1);

    IF v_total_paid <= 0 THEN
      RAISE EXCEPTION 'Tidak ada pembayaran terverifikasi untuk direfund';
    END IF;

    IF v_total_refund > 0 OR NEW.amount IS DISTINCT FROM v_total_paid THEN
      RAISE EXCEPTION 'REFUND harus tepat 100%% dari total pembayaran terverifikasi (diminta: %, diterima: %, refund aktif lain: %)',
        NEW.amount, v_total_paid, v_total_refund;
    END IF;
  END IF;

  -- Penjaga saldo & konsistensi saat DP/FINAL_SETTLEMENT keluar dari VERIFIED (VOID)
  IF TG_OP = 'UPDATE'
     AND OLD.transaction_type IN ('DP', 'FINAL_SETTLEMENT')
     AND OLD.verification_status = 'VERIFIED'
     AND NEW.verification_status IS DISTINCT FROM 'VERIFIED' THEN

    IF OLD.transaction_type = 'DP' THEN
      SELECT EXISTS (
        SELECT 1 FROM "payments"
        WHERE "reservation_id" = NEW.reservation_id
          AND "transaction_type" = 'FINAL_SETTLEMENT'
          AND "verification_status" = 'VERIFIED'
      ) INTO v_has_final;

      IF v_has_final THEN
        RAISE EXCEPTION 'Tidak dapat VOID DP selama FINAL_SETTLEMENT VERIFIED masih aktif';
      END IF;
    END IF;

    SELECT COALESCE(SUM("amount"), 0) INTO v_total_paid
    FROM "payments"
    WHERE "reservation_id" = NEW.reservation_id
      AND "transaction_type" IN ('DP', 'FINAL_SETTLEMENT')
      AND "verification_status" = 'VERIFIED'
      AND "id" <> NEW.id;

    SELECT COALESCE(SUM("amount"), 0) INTO v_total_refund
    FROM "payments"
    WHERE "reservation_id" = NEW.reservation_id
      AND "transaction_type" = 'REFUND'
      AND "verification_status" IN ('PENDING_APPROVAL', 'VERIFIED');

    IF v_total_refund > v_total_paid THEN
      RAISE EXCEPTION 'Tidak dapat VOID pembayaran: total REFUND aktif (%) melebihi sisa pembayaran terverifikasi (%)',
        v_total_refund, v_total_paid;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trg_payments_guard_integrity"
  BEFORE INSERT OR UPDATE OR DELETE ON "payments"
  FOR EACH ROW
  EXECUTE FUNCTION guard_payments_integrity();

-- 8. Trigger Final #3-#6: Proteksi Append-Only (UPDATE, DELETE, & TRUNCATE — FR-13)
CREATE OR REPLACE FUNCTION prevent_audit_table_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Tabel % bersifat append-only dan tidak boleh diubah, dihapus, atau di-TRUNCATE (operasi: %)',
    TG_TABLE_NAME, TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trg_audit_logs_append_only_row"
  BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_table_mutation();

CREATE TRIGGER "trg_audit_logs_no_truncate"
  BEFORE TRUNCATE ON "audit_logs"
  FOR EACH STATEMENT
  EXECUTE FUNCTION prevent_audit_table_mutation();

CREATE TRIGGER "trg_reservation_status_histories_append_only_row"
  BEFORE UPDATE OR DELETE ON "reservation_status_histories"
  FOR EACH ROW
  EXECUTE FUNCTION prevent_audit_table_mutation();

CREATE TRIGGER "trg_reservation_status_histories_no_truncate"
  BEFORE TRUNCATE ON "reservation_status_histories"
  FOR EACH STATEMENT
  EXECUTE FUNCTION prevent_audit_table_mutation();
