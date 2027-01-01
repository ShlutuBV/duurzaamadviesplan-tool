import assert from "node:assert/strict";
import test from "node:test";
import { HOST_REGION_MAP, isPreviewHost, normalizeHost, regionForHost, reportUrl, requestHost, requestOrigin } from "../src/lib/host-region";

test("host mapping lives in one list and covers apex, www and any subdomain", () => {
  assert.deepEqual(
    HOST_REGION_MAP.map((entry) => entry.domain),
    ["duurzaamadviesplan.nl", "duurzaamadviesplan.be", "planrenovationdurable.be"],
  );
  for (const host of ["duurzaamadviesplan.nl", "www.duurzaamadviesplan.nl", "app.duurzaamadviesplan.nl", "portal.duurzaamadviesplan.nl", "mijn.duurzaamadviesplan.nl"]) {
    assert.equal(regionForHost(host), "nederland");
  }
  for (const host of ["duurzaamadviesplan.be", "www.duurzaamadviesplan.be", "portal.duurzaamadviesplan.be", "mijn.duurzaamadviesplan.be"]) {
    assert.equal(regionForHost(host), "vlaanderen");
  }
  for (const host of ["planrenovationdurable.be", "www.planrenovationdurable.be", "mon.planrenovationdurable.be", "portal.planrenovationdurable.be"]) {
    assert.equal(regionForHost(host), "wallonie");
  }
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
      if (name === "x-forwarded-host") return "Portal.Duurzaamadviesplan.NL:443, internal.vercel.app";
      if (name === "host") return "localhost:43123";
      if (name === "x-forwarded-proto") return "https";
      return null;
    },
  };
  assert.equal(requestHost(headers), "portal.duurzaamadviesplan.nl");
  assert.equal(regionForHost(requestHost(headers)), "nederland");
  assert.equal(normalizeHost("WWW.PLANRENOVATIONDURABLE.BE:443"), "www.planrenovationdurable.be");
  assert.equal(requestOrigin(headers), "https://Portal.Duurzaamadviesplan.NL:443");
  assert.equal(reportUrl(requestOrigin(headers), "abc"), "https://Portal.Duurzaamadviesplan.NL:443/rapport/abc");
});

test("lookalike hosts do not map to a region", () => {
  assert.equal(regionForHost("duurzaamadviesplan.nl.example.com"), null);
  assert.equal(regionForHost("notduurzaamadviesplan.be"), null);
  assert.equal(regionForHost("planrenovationdurable.be.attacker.test"), null);
});
