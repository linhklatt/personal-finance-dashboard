import test from "node:test";
import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {encryptSecret,decryptSecret,isEncrypted} from "../src/lib/encryption.ts";
import {hashPassword,verifyPassword} from "../src/lib/password.ts";

test("existing access-token encryption authenticates its ciphertext and owning item",()=>{
  const original=process.env.ENCRYPTION_KEY;
  process.env.ENCRYPTION_KEY=randomBytes(32).toString("base64");
  try{
    const first=encryptSecret("fictional sandbox token","sample-item");
    const second=encryptSecret("fictional sandbox token","sample-item");
    assert.ok(isEncrypted(first));assert.notEqual(first,second);
    assert.equal(decryptSecret(first,"sample-item"),"fictional sandbox token");
    assert.throws(()=>decryptSecret(first,"different-item"));
    const parts=first.split(":");const tag=Buffer.from(parts[2],"base64");tag[0]^=1;parts[2]=tag.toString("base64");
    assert.throws(()=>decryptSecret(parts.join(":"),"sample-item"));
    assert.throws(()=>decryptSecret("plaintext","sample-item"));
  }finally{if(original===undefined)delete process.env.ENCRYPTION_KEY;else process.env.ENCRYPTION_KEY=original;}
});
test("existing password helpers use unique salts and reject wrong passwords",async()=>{
  const a=await hashPassword("fictional-passphrase"),b=await hashPassword("fictional-passphrase");
  assert.notEqual(a,b);assert.equal(await verifyPassword("fictional-passphrase",a),true);
  assert.equal(await verifyPassword("wrong",a),false);
  assert.equal(await verifyPassword("wrong","invalid"),false);
});
