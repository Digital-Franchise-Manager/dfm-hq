import { describe, expect, it, vi } from "vitest";
import { authRedirect, isBrowserSupabaseKey, isSafeAuthOrigin, passwordMeetsMinimum, verifiedIdentityMatches, verifyGatewaySession } from "../../frontend/src/dfm/auth/account-policy";
import {resolveDfmRoute} from "../../frontend/src/dfm/navigation/routes";
const fakeJwt=(role:string)=>"e30."+btoa(JSON.stringify({role})).replace(/=+$/,"")+".signature";
describe("DFM account policy",()=>{
 it("accepts browser keys, refuses service-role and secret keys",()=>{
  expect(isBrowserSupabaseKey("sb_publishable_test")).toBe(true);
  expect(isBrowserSupabaseKey(fakeJwt("anon"))).toBe(true);
  for(const key of ["sb_secret_test",fakeJwt("service_role"),fakeJwt("authenticated"),"bad"]) expect(isBrowserSupabaseKey(key)).toBe(false);
 });
 it("uses same-origin fixed callback paths",()=>{
  expect(authRedirect("https://digitalfranchisemanager.com","confirmation")).toBe("https://digitalfranchisemanager.com/auth/callback");
  expect(authRedirect("https://drl.digitalfranchisemanager.com","recovery")).toBe("https://drl.digitalfranchisemanager.com/auth/reset-password");
  expect(isSafeAuthOrigin("http://localhost:5173")).toBe(true);
  for(const url of ["http://example.com","https://x.test/path","https://x.test/?a=b","https://user@x.test","javascript:alert(1)"]) expect(isSafeAuthOrigin(url)).toBe(false);
 });
 it("enforces new password length without truncating or trimming",()=>{
  expect(passwordMeetsMinimum("x".repeat(11))).toBe(false);
  expect(passwordMeetsMinimum("x".repeat(12))).toBe(true);
  expect(passwordMeetsMinimum("😀".repeat(19))).toBe(false);
 });
 it("requires verified identity match and rejects anonymous identity",()=>{
  expect(verifiedIdentityMatches("a",{id:"a"})).toBe(true);
  expect(verifiedIdentityMatches("a",{id:"b"})).toBe(false);
  expect(verifiedIdentityMatches("a",{id:"a",is_anonymous:true})).toBe(false);
  expect(verifiedIdentityMatches("a",null)).toBe(false);
 });
 it("verifies the gateway response against the expected user",async()=>{
  const request=vi.fn(async()=>new Response(JSON.stringify({authenticated:true,userId:"a"})));
  expect(await verifyGatewaySession("synthetic","a",request)).toBe(true);
  expect(request).toHaveBeenCalledWith("/api/v1/session",expect.objectContaining({cache:"no-store",credentials:"omit",redirect:"error",headers:{Authorization:"Bearer synthetic"}}));
  expect(await verifyGatewaySession("synthetic","b",request)).toBe(false);
  expect(await verifyGatewaySession("synthetic","a",async()=>new Response("",{status:401}))).toBe(false);
 });
 it("resolves account and callback paths",()=>{
  expect(resolveDfmRoute("/account")).toBe("account");
  expect(resolveDfmRoute("/auth/login")).toBe("login");
  expect(resolveDfmRoute("/auth/register")).toBe("register");
  expect(resolveDfmRoute("/auth/recovery")).toBe("recovery");
  expect(resolveDfmRoute("/auth/reset-password")).toBe("resetPassword");
  expect(resolveDfmRoute("/auth/callback")).toBe("authCallback");
 });
});
