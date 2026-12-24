"""Integration with the real Prometheus client, using only in-memory HTTP."""
import json
import unittest

import httpx
from tools.decision_bridge import Decisions, choose


class BridgeTest(unittest.IsolatedAsyncioTestCase):
    async def test_scout(self):
        def respond(request):
            body = json.loads(request.content)
            item = body["questions"]["q0"]
            self.assertEqual(list(item["criteria"]), ["strike", "track", "retreat"])
            self.assertIn("individual", item["instructions"])
            self.assertEqual(json.loads(body["input"])["q0"]["prey"], "Wild boar")
            return httpx.Response(200, json={"answers": {"q0": {
                "type": "choice", "choice": "track", "confidence": .8,
                "probabilities": {"strike": .1, "track": .8, "retreat": .1}}}})

        client = Decisions("offline", transport=httpx.MockTransport(respond))
        row = {"role": "scout", "facts": {"prey": "Wild boar", "range": 2, "stamina": 4},
               "options": ["strike", "track", "retreat"]}
        try:
            self.assertEqual(await choose(client, [row]), [{"pick": "track", "confidence": .8}])
            self.assertIsNone(await choose(client, [{**row, "options": ["steal", "strike"]}]))
            self.assertIsNone(await choose(client, [{**row, "role": "camp"}]))
        finally:
            await client.aclose()

    async def test_decisions(self):
        requests = []

        def respond(request):
            body = json.loads(request.content)
            requests.append(body)
            answers = {}
            for k, item in body["questions"].items():
                a, b = item["criteria"]
                answers[k] = {"type": "choice", "choice": a, "confidence": .9,
                              "probabilities": {a: .9, b: .1}}
            if len(requests) == 2:
                del answers["q1"]
            return httpx.Response(200, json={"answers": answers})

        client = Decisions("offline", transport=httpx.MockTransport(respond))
        rows = [{"role": "camp", "facts": {"rain": True}, "options": ["shelter", "discover"]},
                {"role": "person", "facts": {"hunger": 2}, "options": ["hunt", "wood"]}]
        try:
            self.assertEqual(await choose(client, rows),
                             [{"pick": "shelter", "confidence": .9}, {"pick": "hunt", "confidence": .9}])
            self.assertEqual(requests[0]["model"], "gemini-decision-2")
            self.assertEqual(json.loads(requests[0]["input"]), {"q0": {"rain": True}, "q1": {"hunger": 2}})
            self.assertIsNone(await choose(client, rows))
            self.assertIsNone(await choose(client, rows * 9))
            self.assertEqual(len(requests), 2)
        finally:
            await client.aclose()


if __name__ == "__main__":
    unittest.main()
