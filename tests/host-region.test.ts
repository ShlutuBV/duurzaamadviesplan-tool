import assert from "node:assert/strict";
import test from "node:test";
import { isPreviewHost, normalizeHost, regionForHost, requestHost } from "../src/lib/host-region";

test("production hosts map to the matching region", () => {
  assert.equal(regionForHost("app.duurzaamadviesplan.nl"), "nederland");
  assert.equal(regionForHost("duurzaamadviesplan.nl"), "nederland");
  assert.equal(regionForHost("www.duurzaamadviesplan.nl"), "nederland");
  assert.equal(regionForHost("app.duurzaamadviesplan.be"), "vlaanderen");
  assert.equal(regionForHost("duurzaamadviesplan.be"), "vlaanderen");
  assert.equal(regionForHost("app.planrenovationdurable.be"), "wallonie");
  assert.equal(regionForHost("planrenovationdurable.be"), "wallonie");
});

test("preview and local hosts keep the region picker", () => {
  for (const host of ["localhost", "localhost:43123", "127.0.0.1", "127.0.0.1:3000", "duurzaamadviesplan.vercel.app", "preview-123.vercel.app"]) {
    assert.equal(regionForHost(host), null);
    assert.equal(isPreviewHost(host), true);
  }
});

test("forwarded host wins and ports are ignored", () => {
  const headers = {
    get(name: string) {
      if (name === "x-forwarded-host") return "App.Duurzaamadviesplan.NL:443, internal.vercel.app";
      if (name === "host") return "localhost:43123";
      return null;
    },
  };
  assert.equal(requestHost(headers), "app.duurzaamadviesplan.nl");
  assert.equal(regionForHost(requestHost(headers)), "nederland");
  assert.equal(normalizeHost("APP.PLANRENOVATIONDURABLE.BE:443"), "app.planrenovationdurable.be");
});

test("lookalike hosts do not map to a region", () => {
  assert.equal(regionForHost("duurzaamadviesplan.nl.example.com"), null);
  assert.equal(regionForHost("notduurzaamadviesplan.be"), null);
  assert.equal(regionForHost("planrenovationdurable.be.attacker.test"), null);
});
