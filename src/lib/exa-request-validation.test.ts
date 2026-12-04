import {describe,expect,it} from "vitest";
import {isValidDomain,isValidIsoDate,readLimitedJson} from "./exa-request-validation";
describe("Exa request validation",()=>{
 it("accepts ordinary domains and rejects malformed hostnames",()=>{
  expect(isValidDomain("example.com")).toBe(true);
  expect(isValidDomain("sub.example.co.uk")).toBe(true);
  expect(isValidDomain("https://example.com")).toBe(false);
  expect(isValidDomain("-bad.example")).toBe(false);
  expect(isValidDomain("bad..example")).toBe(false);
 });
 it("rejects impossible calendar dates",()=>{
  expect(isValidIsoDate("2026-12-04")).toBe(true);
  expect(isValidIsoDate("2026-02-30")).toBe(false);
  expect(isValidIsoDate("not-a-date")).toBe(false);
 });
 it("enforces body size without trusting Content-Length",async()=>{
  const oversized="x".repeat(9000);
  const stream=new ReadableStream<Uint8Array>({start(c){c.enqueue(new TextEncoder().encode(JSON.stringify({query:oversized})));c.close();}});
  const request=new Request("https://example.test/api",{method:"POST",body:stream,duplex:"half"} as RequestInit);
  expect(request.headers.has("content-length")).toBe(false);
  expect(await readLimitedJson(request,8000)).toEqual({ok:false,status:413});
 });
 it("parses valid JSON and rejects malformed JSON",async()=>{
  const ok=new Request("https://example.test/api",{method:"POST",body:JSON.stringify({query:"abc"})});
  expect(await readLimitedJson(ok,8000)).toEqual({ok:true,value:{query:"abc"}});
  const bad=new Request("https://example.test/api",{method:"POST",body:"{"});
  expect(await readLimitedJson(bad,8000)).toEqual({ok:false,status:400});
 });
});