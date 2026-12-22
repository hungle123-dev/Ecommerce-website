-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actor_account_id" UUID,
    "action" VARCHAR(60) NOT NULL,
    "entity_type" VARCHAR(40) NOT NULL,
    "entity_id" VARCHAR(64),
    "data" JSONB NOT NULL DEFAULT '{}',
    "request_id" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_account_id_created_at_idx" ON "audit_logs"("actor_account_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CHECK viết tay
-- Nhật ký chỉ thêm, hành động dạng <thực thể>.<động từ>
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_action_format_check"
  CHECK ("action" ~ '^[a-z][a-z_]*\.[a-z][a-z_]*$');
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_data_object_check"
  CHECK (jsonb_typeof("data") = 'object');
-- Slug danh mục: chữ thường không dấu, số và gạch nối đơn
ALTER TABLE "categories" ADD CONSTRAINT "categories_slug_format_check"
  CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "categories" ADD CONSTRAINT "categories_name_not_blank_check"
  CHECK (btrim("name") <> '');
