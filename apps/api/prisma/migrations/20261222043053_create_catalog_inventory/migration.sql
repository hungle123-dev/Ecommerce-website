-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ProductGender" AS ENUM ('MEN', 'WOMEN', 'UNISEX');

-- CreateEnum
CREATE TYPE "ColorwayStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'HIDDEN', 'ARCHIVED');

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "parent_id" UUID,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "category_id" UUID,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "gender" "ProductGender" NOT NULL DEFAULT 'UNISEX',
    "status" "ProductStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collections" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "slug" VARCHAR(80) NOT NULL,
    "visible" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_collections" (
    "collection_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,

    CONSTRAINT "product_collections_pkey" PRIMARY KEY ("collection_id","product_id")
);

-- CreateTable
CREATE TABLE "colorways" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "color_name" VARCHAR(40) NOT NULL,
    "color_family" VARCHAR(40) NOT NULL,
    "price_vnd" INTEGER NOT NULL,
    "compare_at_vnd" INTEGER,
    "published_at" TIMESTAMP(3),
    "status" "ColorwayStatus" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "colorways_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "skus" (
    "id" UUID NOT NULL,
    "colorway_id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "size_code" VARCHAR(10) NOT NULL,
    "size_sort" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "skus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_items" (
    "sku_id" UUID NOT NULL,
    "on_hand" INTEGER NOT NULL DEFAULT 0,
    "reserved" INTEGER NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_items_pkey" PRIMARY KEY ("sku_id")
);

-- CreateTable
CREATE TABLE "stock_movements" (
    "id" UUID NOT NULL,
    "sku_id" UUID NOT NULL,
    "delta_on_hand" INTEGER NOT NULL,
    "delta_reserved" INTEGER NOT NULL DEFAULT 0,
    "reason" VARCHAR(40) NOT NULL,
    "actor" VARCHAR(80) NOT NULL,
    "operation_ref" VARCHAR(120) NOT NULL,
    "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "categories_parent_id_display_order_idx" ON "categories"("parent_id", "display_order");

-- CreateIndex
CREATE UNIQUE INDEX "categories_parent_id_slug_key" ON "categories"("parent_id", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "categories_root_slug_key" ON "categories"("slug") WHERE (parent_id IS NULL);

-- CreateIndex
CREATE INDEX "products_category_id_status_idx" ON "products"("category_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");

-- CreateIndex
CREATE INDEX "product_collections_product_id_idx" ON "product_collections"("product_id");

-- CreateIndex
CREATE UNIQUE INDEX "colorways_slug_key" ON "colorways"("slug");

-- CreateIndex
CREATE INDEX "colorways_product_id_status_idx" ON "colorways"("product_id", "status");

-- CreateIndex
CREATE INDEX "colorways_status_published_at_idx" ON "colorways"("status", "published_at");

-- CreateIndex
CREATE UNIQUE INDEX "skus_code_key" ON "skus"("code");

-- CreateIndex
CREATE UNIQUE INDEX "skus_colorway_id_size_code_key" ON "skus"("colorway_id", "size_code");

-- CreateIndex
CREATE INDEX "stock_movements_sku_id_occurred_at_id_idx" ON "stock_movements"("sku_id", "occurred_at" DESC, "id" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "stock_movements_operation_ref_sku_id_reason_key" ON "stock_movements"("operation_ref", "sku_id", "reason");

-- AddForeignKey
ALTER TABLE "categories" ADD CONSTRAINT "categories_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_collections" ADD CONSTRAINT "product_collections_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_collections" ADD CONSTRAINT "product_collections_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "colorways" ADD CONSTRAINT "colorways_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "skus" ADD CONSTRAINT "skus_colorway_id_fkey" FOREIGN KEY ("colorway_id") REFERENCES "colorways"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_items" ADD CONSTRAINT "stock_items_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "skus"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_sku_id_fkey" FOREIGN KEY ("sku_id") REFERENCES "stock_items"("sku_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECK viết tay: Prisma chưa khai báo được CHECK trong schema.
-- Test tích hợp (test/integration/catalog-inventory.spec.ts) kiểm tra từng ràng buộc dưới đây.

-- BR-IN02, BR-IN03: tồn không âm, 0 <= reserved <= on_hand
ALTER TABLE "stock_items"
  ADD CONSTRAINT "stock_items_reserved_within_on_hand_check" CHECK ("reserved" >= 0 AND "reserved" <= "on_hand");

-- Giá bán là số nguyên VND dương; giá tham chiếu rỗng hoặc lớn hơn giá bán
ALTER TABLE "colorways"
  ADD CONSTRAINT "colorways_price_vnd_positive_check" CHECK ("price_vnd" > 0);
ALTER TABLE "colorways"
  ADD CONSTRAINT "colorways_compare_at_vnd_check" CHECK ("compare_at_vnd" IS NULL OR "compare_at_vnd" > "price_vnd");

-- Số thứ tự cỡ và phiên bản không âm
ALTER TABLE "skus"
  ADD CONSTRAINT "skus_size_sort_check" CHECK ("size_sort" >= 0);
ALTER TABLE "categories"
  ADD CONSTRAINT "categories_version_check" CHECK ("version" >= 1);
ALTER TABLE "products"
  ADD CONSTRAINT "products_version_check" CHECK ("version" >= 1);
ALTER TABLE "stock_items"
  ADD CONSTRAINT "stock_items_version_check" CHECK ("version" >= 1);

-- Danh mục không là cha của chính nó (chu trình dài hơn kiểm tra trong transaction)
ALTER TABLE "categories"
  ADD CONSTRAINT "categories_not_own_parent_check" CHECK ("parent_id" IS NULL OR "parent_id" <> "id");

-- BR-IN10: mỗi dòng lịch sử phải thật sự thay đổi một trong hai số dư
ALTER TABLE "stock_movements"
  ADD CONSTRAINT "stock_movements_nonzero_check" CHECK ("delta_on_hand" <> 0 OR "delta_reserved" <> 0);
