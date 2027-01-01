import { getSession } from "@/server/auth/session";
import { requirePermission } from "@/server/auth/authorization";
import { getNewsById } from "@/server/domain/news";
import { getDb } from "@/server/db";
import { newsMedia } from "@/server/db/schema";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getErrorMessage, ERROR_CODES } from "@/lib/constants";
function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (message === "UNAUTHENTICATED") return Response.json({ error: { code: ERROR_CODES.UNAUTHENTICATED, message: getErrorMessage(ERROR_CODES.UNAUTHENTICATED) } }, { status: 401 });
  if (message === "MUST_CHANGE_PASSWORD") return Response.json({ error: { code: ERROR_CODES.MUST_CHANGE_PASSWORD, message: getErrorMessage(ERROR_CODES.MUST_CHANGE_PASSWORD) } }, { status: 403 });
  if (message === "FORBIDDEN" || message.startsWith("FORBIDDEN:")) return Response.json({ error: { code: ERROR_CODES.FORBIDDEN, message: getErrorMessage(ERROR_CODES.FORBIDDEN) } }, { status: 403 });
  if (message.startsWith("NOT_FOUND:")) return Response.json({ error: { code: ERROR_CODES.NOT_FOUND, message: message.slice(10) } }, { status: 404 });
  if (message.startsWith("CONFLICT:")) return Response.json({ error: { code: ERROR_CODES.CONFLICT, message: message.slice(8) } }, { status: 409 });
  if (message.startsWith("VALIDATION_FAILED:")) return Response.json({ error: { code: ERROR_CODES.VALIDATION_FAILED, message: message.slice(18) } }, { status: 400 });
  return Response.json({ error: { code: ERROR_CODES.INTERNAL_ERROR, message: getErrorMessage(ERROR_CODES.INTERNAL_ERROR) } }, { status: 500 });
}


type Context = {params: Promise<{id:string;kind:string}>};
async function handle(request: Request, context: Context) {
  try {
    const session = await getSession();
    if (!session) return errorResponse(new Error("UNAUTHENTICATED"));
    const read = request.method === "GET";
    requirePermission(session.account, read ? "news:read" : "news:update");
    const {id,kind} = await context.params;
    if (!z.string().uuid().safeParse(id).success || !["cover","attachment"].includes(kind)) return new Response(null,{status:400});
    if (!await getNewsById(id,session.account.id,session.account.role)) return new Response(null,{status:404});
    const db = getDb();
    const where = and(eq(newsMedia.newsId,id),eq(newsMedia.kind,kind));
    if (read) {
      const [file] = await db.select().from(newsMedia).where(where).limit(1);
      if (!file) return new Response(null,{status:404});
      return new Response(new Uint8Array(Buffer.from(file.payload,"base64")), {headers:{"Content-Type":file.mime,"Content-Disposition":kind==="attachment"?'attachment; filename="lampiran.pdf"':"inline","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
    }
    if (request.headers.get("origin") !== new URL(request.url).origin) return new Response(null,{status:403});
    if (request.method === "DELETE") {
      await db.delete(newsMedia).where(where);
      return Response.json({success:true});
    }
    const mime = request.headers.get("content-type") || "";
    const reader = request.body?.getReader();
    if (!reader) return new Response(null,{status:400});
    const chunks: Uint8Array[] = [];
    let size=0;
    while(true) {
      const {done,value}=await reader.read();
      if(done) break;
      size+=value.length;
      if(size>2097152){await reader.cancel();return new Response(null,{status:413});}
      chunks.push(value);
    }
    const bytes=Buffer.concat(chunks);
    const valid=kind==="attachment" ? mime==="application/pdf" && bytes.subarray(0,5).toString()==="%PDF-" :
      (mime==="image/jpeg" && bytes.subarray(0,3).toString("hex")==="ffd8ff") ||
      (mime==="image/png" && bytes.subarray(0,8).toString("hex")==="89504e470d0a1a0a") ||
      (mime==="image/webp" && bytes.subarray(0,4).toString()==="RIFF" && bytes.subarray(8,12).toString()==="WEBP");
    if(!valid) return new Response(null,{status:415});
    const payload=bytes.toString("base64");
    await db.insert(newsMedia).values({newsId:id,kind,mime,payload}).onConflictDoUpdate({target:[newsMedia.newsId,newsMedia.kind],set:{mime,payload}});
    return Response.json({success:true});
  } catch(error){return errorResponse(error);}
}
export const GET=handle;
export const PUT=handle;
export const DELETE=handle;
