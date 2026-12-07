import test from "node:test";
import assert from "node:assert/strict";
import { rateLimitMessage } from "../src/lib/rateLimitMessage.ts";
test("429-tijdstip in Belgische wintertijd", () => assert.match(rateLimitMessage("2026-12-07T11:00:00.000Z"), /vanaf 12:00 \(Belgische tijd\)/));
test("429-tijdstip in Belgische zomertijd", () => assert.match(rateLimitMessage("2026-07-07T11:00:00.000Z"), /vanaf 13:00 \(Belgische tijd\)/));
test("zonder tijdstip neutrale melding", () => assert.match(rateLimitMessage(undefined), /later opnieuw/));
