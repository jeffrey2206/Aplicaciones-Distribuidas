const {
  getEmitterFromCookieHeader,
  getEmitterFromCookies,
  isRegisteredEmitter,
  normalizeUsername,
} = require("../src/utils/identity");

describe("identity utilities", () => {
  test("normalizes emitter names", () => {
    expect(normalizeUsername("  Brigada   Central  ")).toBe("Brigada Central");
  });

  test("validates registered emitters", () => {
    expect(isRegisteredEmitter("Operador_01")).toBe(true);
    expect(isRegisteredEmitter("")).toBe(false);
    expect(isRegisteredEmitter("   ")).toBe(false);
  });

  test("reads username from express cookies", () => {
    expect(getEmitterFromCookies({ username: "Seguridad Norte" })).toBe(
      "Seguridad Norte",
    );
  });

  test("reads encoded username from socket cookie header", () => {
    expect(
      getEmitterFromCookieHeader("session=abc; username=Brigada%20Sur"),
    ).toBe("Brigada Sur");
  });

  test("rejects missing socket cookie header", () => {
    expect(getEmitterFromCookieHeader()).toBeNull();
  });
});
