import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";
import { isUploadFileLike, storeProductUpload } from "@/lib/product-upload";

export const runtime = "nodejs";

function sameOriginOk(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  return true;
}

export async function POST(request: Request) {
  const session = await requireAdmin();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Нужна авторизация" }, { status: 401 });
  }
  if (!sameOriginOk(request)) {
    return NextResponse.json({ ok: false, error: "Запрос отклонён" }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "Не удалось прочитать файл. Если фото с телефона — сожмите его или выберите качество поменьше",
      },
      { status: 413 },
    );
  }

  const file = formData.get("file");
  if (!isUploadFileLike(file)) {
    return NextResponse.json({ ok: false, error: "Файл не найден" }, { status: 400 });
  }

  try {
    const result = await storeProductUpload(file);
    if (!result.ok) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result);
  } catch (error) {
    console.error("product-media upload failed", error);
    return NextResponse.json(
      { ok: false, error: "Ошибка сохранения файла на сервере" },
      { status: 500 },
    );
  }
}
