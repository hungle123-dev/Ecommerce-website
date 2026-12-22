-- AlterTable
ALTER TABLE "colorways" ADD COLUMN     "display_order" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "skus" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;

-- CHECK viết tay
ALTER TABLE "colorways" ADD CONSTRAINT "colorways_version_check" CHECK ("version" >= 1);
ALTER TABLE "colorways" ADD CONSTRAINT "colorways_slug_format_check"
  CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$');
ALTER TABLE "colorways" ADD CONSTRAINT "colorways_color_name_not_blank_check"
  CHECK (btrim("color_name") <> '');
ALTER TABLE "products" ADD CONSTRAINT "products_name_not_blank_check"
  CHECK (btrim("name") <> '');
-- Mã SKU chữ hoa, số và gạch nối, ví dụ VEL01-BLK-42
ALTER TABLE "skus" ADD CONSTRAINT "skus_code_format_check"
  CHECK ("code" ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$');
ALTER TABLE "skus" ADD CONSTRAINT "skus_size_code_not_blank_check"
  CHECK (btrim("size_code") <> '');
