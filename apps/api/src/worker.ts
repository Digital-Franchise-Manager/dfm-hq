interface Env { RATE_LIMIT?: {limit(input:{key:string}):Promise<{success:boolean}>}; SUPABASE_URL?: string; SUPABASE_PUBLISHABLE_KEY?: string; ALLOWED_ORIGIN?: string; DFM_GIT_SHA?: string; CF_VERSION_METADATA?: { id: string } }
export default {
 async fetch(request: Request, env: Env): Promise<Response> {
  const id = crypto.randomUUID();
  const origin = request.headers.get("Origin");
  const headers = new Headers({"Content-Type":"application/json","Cache-Control":"no-store","X-Request-ID":id,"Vary":"Origin","X-Content-Type-Options":"nosniff"});
  const reply = (status:number, body:unknown) => new Response(JSON.stringify(body),{status,headers});
  const allowedOrigins = (env.ALLOWED_ORIGIN ?? "").split(",").map(value => value.trim()).filter(Boolean);
  if(origin && !allowedOrigins.includes(origin)) return reply(403,{error:"Origin denied"});
  if(origin) headers.set("Access-Control-Allow-Origin",origin);
  if(request.method==="OPTIONS"){headers.set("Access-Control-Allow-Methods","GET, OPTIONS");headers.set("Access-Control-Allow-Headers","Authorization, Content-Type");return new Response(null,{status:204,headers});}
  const path = new URL(request.url).pathname;
  if(request.method!=="GET") return reply(405,{error:"Method not allowed"});
  if(path==="/api/v1/health") {
   const sha = env.DFM_GIT_SHA;
   return reply(200,{status:"ok",authConfigured:!!(env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY),
    rateLimitConfigured:!!env.RATE_LIMIT, gitCommit:sha && /^[a-f0-9]{40}$/.test(sha) ? sha : null,
    workerVersion:env.CF_VERSION_METADATA?.id ?? null});
  }
  if(path!=="/api/v1/session") return reply(404,{error:"Not found"});
  if(!env.RATE_LIMIT) return reply(503,{error:"Rate limiting unavailable"});
  try {const result=await env.RATE_LIMIT.limit({key:request.headers.get("CF-Connecting-IP") || "unknown"});if(!result.success){headers.set("Retry-After","60");return reply(429,{error:"Too many requests"});}} catch {return reply(503,{error:"Rate limiting unavailable"});}
  const token=request.headers.get("Authorization");
  if(!token || token.length > 8192 || !/^Bearer [^\s]+$/.test(token)) return reply(401,{error:"Unauthorized"});
  if(!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY) return reply(503,{error:"Authentication unavailable"});
  try {
   const response=await fetch(new URL("/auth/v1/user",env.SUPABASE_URL),{headers:{Authorization:token,apikey:env.SUPABASE_PUBLISHABLE_KEY},redirect:"error"});
   if(response.status===401 || response.status===403) return reply(401,{error:"Unauthorized"});
   if(!response.ok) return reply(503,{error:"Authentication unavailable"});
   const user=await response.json() as {id?:unknown};
   if(typeof user.id!=="string" || !user.id) return reply(401,{error:"Unauthorized"});
   return reply(200,{authenticated:true,userId:user.id});
  } catch {return reply(503,{error:"Authentication unavailable"});}
 }
};
