// Visar aktiv effekt i en virtuell komponent, där negativa värden blir 0 W.
// För Shelly-enheter med EM1-komponent (t.ex. Shelly EM Gen3/Gen4,
// EM Mini Gen4 och Pro EM).

let CONFIG = {
  em1Id: 0,                    // Mätkanal: 0 = första, 1 = andra
  vcId: 200,                   // Den virtuella komponentens ID (200-299)
  vcName: "Effekt utan minus", // Namn som visas i appen och webbgränssnittet
  minPower: 0,                 // Värden under detta visas som 0 W, t.ex. 2
  intervalMs: 1000             // Hur ofta värdet läses av
};

let vc = null;
let lastValue = null;

function update() {
  let em = Shelly.getComponentStatus("em1", CONFIG.em1Id);

  // Saknas mätvärde behålls det senaste, så att ett fel inte ser ut som 0 W.
  if (!em || typeof em.act_power !== "number") return;

  let power = em.act_power;
  if (power < 0 || power < CONFIG.minPower) power = 0;
  power = Math.round(power * 10) / 10;

  // Skriv bara när värdet har ändrats.
  if (power !== lastValue) {
    vc.setValue(power);
    lastValue = power;
  }
}

function start() {
  vc = Virtual.getHandle("number:" + CONFIG.vcId);
  if (!vc) {
    print("Fel: hittar inte number:" + CONFIG.vcId);
    return;
  }
  update();
  Timer.set(CONFIG.intervalMs, true, update);
  print("Startat: em1:" + CONFIG.em1Id + " -> number:" + CONFIG.vcId);
}

function init() {
  if (!Shelly.getComponentStatus("em1", CONFIG.em1Id)) {
    print("Fel: enheten saknar em1:" + CONFIG.em1Id);
    return;
  }

  let existing = Shelly.getComponentConfig("number", CONFIG.vcId);
  if (existing) {
    // Skriv inte över en komponent som används till något annat.
    if (existing.name !== CONFIG.vcName) {
      print("Fel: number:" + CONFIG.vcId + " finns redan med ett annat namn. Byt vcId eller vcName.");
      return;
    }
    start();
    return;
  }

  Shelly.call("Virtual.Add", {
    type: "number",
    id: CONFIG.vcId,
    config: {
      name: CONFIG.vcName,
      min: 0,
      max: 100000,
      default_value: 0,
      persisted: false,
      meta: { ui: { view: "label", unit: "W", step: 0.1 } }
    }
  }, function (result, errorCode, errorMessage) {
    if (errorCode !== 0) {
      print("Fel: kunde inte skapa komponenten: " + errorMessage);
      return;
    }
    start();
  });
}

init();
