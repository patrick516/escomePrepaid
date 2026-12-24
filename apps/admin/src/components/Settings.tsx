import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";

export function Settings() {
  const [liveMode, setLiveMode] = useState(false);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Vending Mode</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-gray-600">
            Sandbox mode uses simulated tokens for demos. Live mode would call PayChangu's real
            ESCOM biller once production credentials exist — this toggle is a placeholder; it is
            not yet wired to the backend.
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLiveMode((v) => !v)}
              className={`relative h-6 w-11 rounded-full transition-colors ${
                liveMode ? "bg-escom-green" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  liveMode ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
            <Badge variant={liveMode ? "active" : "pending"}>
              {liveMode ? "Live (not yet connected)" : "Sandbox"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>ESCOM Regions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-3 text-sm text-gray-600">
            ESCOM organises customer service by region, each with its own contact line. Use the
            region matching the meter's physical location when provisioning.
          </p>
          <ul className="grid grid-cols-2 gap-2 text-sm text-gray-800">
            <li>Central Region</li>
            <li>Northern Region</li>
            <li>Southern Region</li>
            <li>Eastern Region</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Key Revision Number (KRN)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-gray-600">
          <p>
            KRN identifies which version of a meter's cryptographic key is in use. ESCOM ran a
            national upgrade from KRN1 to KRN2 as part of its Token Identifier rollout; new meters
            are provisioned as KRN2 by default.
          </p>
          <p>
            A meter still showing KRN1 in this system should be flagged for an ESCOM key upgrade
            before relying on it for vending.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
