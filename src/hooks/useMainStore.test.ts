// Characterization tests for the order store. They drive the store through the
// same action sequences the UI uses and pin the behavior at commit b9ca85d,
// including known bugs (marked "current behavior"), so any change is deliberate.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cloud = vi.hoisted(() => ({
  saveOrdersToCloud: vi.fn(async (_orders: unknown) => ({ success: true })),
  fetchOrdersFromCloud: vi.fn(async () => ({ success: true, data: [] as unknown[] })),
}));
vi.mock("@/actions/kvActions", () => cloud);

import { useMainStore } from "./useMainStore";
import type { Order } from "@/types/order";

const store = () => useMainStore.getState();

/** Same calls the main "เพิ่ม" modal makes: type into the form, stage, repeat, confirm. */
function enterViaMainModal(
  customer: { name: string; color: string },
  lines: Array<{ number: string; price: number; setType: string }>,
) {
  store().editNewOrder({ name: customer.name, color: customer.color, number: "" });
  for (const line of lines) {
    store().editNewOrder({ setType: line.setType, price: line.price, number: line.number });
    store().stageCurrentOrder();
  }
  store().commitStagedOrders();
}

const rows = () =>
  store().orders.map(({ name, number, top, tod, bot, sum }) => ({ name, number, top, tod, bot, sum }));

beforeEach(() => {
  vi.useFakeTimers();
  cloud.saveOrdersToCloud.mockClear();
  cloud.fetchOrdersFromCloud.mockClear();
  useMainStore.setState(useMainStore.getInitialState(), true);
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe("adding orders through the main entry modal", () => {
  it("stages each line, clears only the number, and commits all staged rows", () => {
    store().editNewOrder({ name: "A", color: "cA", setType: "บน", price: 10, number: "12" });
    store().stageCurrentOrder();
    expect(store().newOrders).toMatchObject({ name: "A", price: 10, setType: "บน", number: "" });
    expect(store().stagedOrders).toHaveLength(1);
    expect(store().orders).toHaveLength(0);

    store().editNewOrder({ number: "34" });
    store().stageCurrentOrder();
    store().commitStagedOrders();

    expect(store().stagedOrders).toEqual([]);
    expect(rows()).toEqual([
      { name: "A", number: "12", top: 10, tod: 0, bot: 0, sum: 0 },
      { name: "A", number: "34", top: 10, tod: 0, bot: 0, sum: 20 },
    ]);
  });

  it("does nothing when staging with no preview or committing with nothing staged", () => {
    store().stageCurrentOrder();
    store().commitStagedOrders();
    expect(store().orders).toEqual([]);
  });

  it("removes a single staged row and can clear all staged rows", () => {
    store().editNewOrder({ name: "A", color: "cA", setType: "ชุด (บน)", price: 5, number: "12" });
    store().stageCurrentOrder();
    const [first] = store().stagedOrders;
    store().removeStagedOrder(first.id);
    expect(store().stagedOrders.map((o) => o.number)).toEqual(["21"]);
    store().clearStagedOrders();
    expect(store().stagedOrders).toEqual([]);
  });
});

describe("merging, ordering and per-customer totals", () => {
  it("merges a repeated number for the same customer by adding amounts", () => {
    enterViaMainModal({ name: "A", color: "cA" }, [
      { number: "12", price: 10, setType: "บน" },
      { number: "12", price: 5, setType: "ล่าง" },
    ]);
    expect(rows()).toEqual([{ name: "A", number: "12", top: 10, tod: 0, bot: 5, sum: 15 }]);
  });

  it("orders customers by first appearance, rows by entry time, and puts the subtotal on each customer's last row", () => {
    vi.setSystemTime(1_000);
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    vi.setSystemTime(2_000);
    enterViaMainModal({ name: "B", color: "cB" }, [{ number: "34", price: 20, setType: "บน+ล่าง" }]);
    vi.setSystemTime(3_000);
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "56", price: 1, setType: "บน+ล่าง+โต๊ด" }]);

    expect(rows()).toEqual([
      { name: "A", number: "12", top: 10, tod: 0, bot: 0, sum: 0 },
      { name: "A", number: "56", top: 1, tod: 1, bot: 1, sum: 13 },
      { name: "B", number: "34", top: 20, tod: 0, bot: 20, sum: 40 },
    ]);
    expect(store().summaryOrders.map(({ name, number, top, tod, bot, sum, isPaid }) => ({ name, number, top, tod, bot, sum, isPaid }))).toEqual([
      { name: "A", number: "12 56", top: 11, tod: 1, bot: 1, sum: 13, isPaid: false },
      { name: "B", number: "34", top: 20, tod: 0, bot: 20, sum: 40, isPaid: false },
    ]);
    expect(store().total).toBe(53);
    expect(store().currentAmount).toBe(0);
    expect(store().uniqOrder.map((o) => o.name)).toEqual(["A", "B"]);
  });

  it("treats the same name with a different colour as a separate customer", () => {
    enterViaMainModal({ name: "A", color: "c1" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "A", color: "c2" }, [{ number: "12", price: 10, setType: "บน" }]);
    expect(store().orders).toHaveLength(2);
    expect(store().summaryOrders).toHaveLength(2);
    expect(store().total).toBe(20);
  });

  it("current behavior (bug B4): keeps orders with an empty name but leaves them out of every total", () => {
    enterViaMainModal({ name: "", color: "c0" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "34", price: 7, setType: "บน" }]);
    expect(store().orders.map((o) => o.name)).toEqual(["", "A"]);
    expect(store().summaryOrders.map((s) => s.name)).toEqual(["A"]);
    expect(store().uniqOrder.map((o) => o.name)).toEqual(["A"]);
    expect(store().total).toBe(7);
  });
});

describe("paid status", () => {
  it("updates the amount received and keeps paid marks when orders change", () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "B", color: "cB" }, [{ number: "34", price: 30, setType: "บน" }]);
    const b = store().summaryOrders.find((s) => s.name === "B")!;

    store().onPaidOrder(true, b.id);
    expect(store().currentAmount).toBe(30);
    expect(store().total).toBe(40);

    enterViaMainModal({ name: "B", color: "cB" }, [{ number: "56", price: 5, setType: "บน" }]);
    expect(store().summaryOrders.find((s) => s.name === "B")).toMatchObject({ id: b.id, isPaid: true, sum: 35 });
    expect(store().currentAmount).toBe(35);

    store().onPaidOrder(false, b.id);
    expect(store().currentAmount).toBe(0);
  });

  it("current behavior (bug B8): paid status is never sent to the cloud", () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    vi.runAllTimers();
    cloud.saveOrdersToCloud.mockClear();
    store().onPaidOrder(true, store().summaryOrders[0].id);
    vi.runAllTimers();
    expect(cloud.saveOrdersToCloud).not.toHaveBeenCalled();
  });
});

describe("per-customer modal (แก้ไข)", () => {
  /** Same calls UserOrdersConfig makes when it opens for a customer. */
  function openCustomerModal(name: string, color: string) {
    store().makePreviewOrderForUser(store().newOrders.setType || "บน", Date.now(), color);
    store().clearPreviewOrder();
    store().editNewOrder({ name });
  }

  it("adds orders directly to the table and clears the number", () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    openCustomerModal("A", "cA");
    store().editNewOrder({ setType: "ล่าง", color: "cA" });
    store().editNewOrder({ number: "77", price: 4 });
    store().addOrderForUser();

    expect(rows()).toEqual([
      { name: "A", number: "12", top: 10, tod: 0, bot: 0, sum: 0 },
      { name: "A", number: "77", top: 0, tod: 0, bot: 4, sum: 14 },
    ]);
    expect(store().newOrders.number).toBe("");
    expect(store().previewOrderForUser).toEqual([]);
  });

  it("deletes a single order and recomputes totals", () => {
    enterViaMainModal({ name: "A", color: "cA" }, [
      { number: "12", price: 10, setType: "บน" },
      { number: "34", price: 3, setType: "บน" },
    ]);
    store().removeOrder(store().orders[0].id);
    expect(rows()).toEqual([{ name: "A", number: "34", top: 3, tod: 0, bot: 0, sum: 3 }]);
    expect(store().total).toBe(3);
  });

  it("current behavior (bug B1): a cleared price field stores NaN on the row, and totals count it as 0", () => {
    openCustomerModal("A", "cA");
    store().editNewOrder({ setType: "บน", color: "cA" });
    store().editNewOrder({ number: "12", price: parseInt("") });
    store().addOrderForUser();
    expect(store().orders[0].top).toBeNaN();
    expect(store().orders[0].sum).toBe(0);
    expect(store().total).toBe(0);
  });

  it("current behavior (bug B2): typing then deleting the number adds an order with an empty number", () => {
    openCustomerModal("A", "cA");
    store().editNewOrder({ setType: "บน", color: "cA", price: 10 });
    store().editNewOrder({ number: "1" });
    store().editNewOrder({ number: "" });
    store().addOrderForUser();
    expect(rows()).toEqual([{ name: "A", number: "", top: 10, tod: 0, bot: 0, sum: 10 }]);
  });

  it("current behavior (bug B9): without tapping a type button, orders take the form's last colour and split the customer", () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "B", color: "cB" }, [{ number: "34", price: 10, setType: "บน" }]);
    openCustomerModal("A", "cA");
    store().editNewOrder({ number: "56" });
    store().addOrderForUser();

    const added = store().orders.find((o) => o.number === "56")!;
    expect(added).toMatchObject({ name: "A", color: "cB" });
    expect(store().summaryOrders.filter((s) => s.name === "A")).toHaveLength(2);
  });
});

describe("renaming a customer", () => {
  it("renames only the matching name + colour, keeps paid status, and follows the active filter", () => {
    enterViaMainModal({ name: "A", color: "c1" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "A", color: "c2" }, [{ number: "34", price: 10, setType: "บน" }]);
    const first = store().summaryOrders[0];
    store().onPaidOrder(true, first.id);
    store().changeKeyword("A");

    store().updateCustomerName("A", "Z", "c1");

    expect(store().orders.map((o) => `${o.name}/${o.color}`)).toEqual(["Z/c1", "A/c2"]);
    expect(store().summaryOrders.find((s) => s.name === "Z")).toMatchObject({ id: first.id, isPaid: true });
    expect(store().filterKeyword).toBe("Z");
    expect(store().currentAmount).toBe(10);
  });

  it("ignores an empty or unchanged name", () => {
    enterViaMainModal({ name: "A", color: "c1" }, [{ number: "12", price: 10, setType: "บน" }]);
    store().updateCustomerName("A", "", "c1");
    store().updateCustomerName("A", "A", "c1");
    expect(store().orders[0].name).toBe("A");
  });
});

describe("cloud sync", () => {
  it("saves the full order list once, 2 seconds after the last change", async () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    vi.advanceTimersByTime(1_500);
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "34", price: 10, setType: "บน" }]);
    vi.advanceTimersByTime(1_999);
    expect(cloud.saveOrdersToCloud).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(cloud.saveOrdersToCloud).toHaveBeenCalledTimes(1);
    const saved = cloud.saveOrdersToCloud.mock.calls[0][0] as Order[];
    expect(saved.map((o) => o.number)).toEqual(["12", "34"]);
    expect(store().lastSynced).not.toBeNull();
    expect(store().isSyncing).toBe(false);
  });

  it("delete-all clears local orders and totals and uploads an empty list", async () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    store().removeAllOrder();
    expect(store()).toMatchObject({ orders: [], uniqOrder: [], summaryOrders: [], total: 0, currentAmount: 0 });
    await vi.runAllTimersAsync();
    expect(cloud.saveOrdersToCloud).toHaveBeenLastCalledWith([]);
  });

  it("hydration replaces local orders with a non-empty cloud list and re-summarizes (customer order = first position in the stored list, not earliest tm)", async () => {
    enterViaMainModal({ name: "Local", color: "cL" }, [{ number: "99", price: 1, setType: "บน" }]);
    const cloudOrders: Order[] = [
      { id: "b", tm: 2, name: "B", number: "34", top: 0, tod: 5, bot: 0, sum: 0, color: "cB" },
      { id: "a", tm: 1, name: "A", number: "12", top: 10, tod: 0, bot: 0, sum: 0, color: "cA" },
      { id: "a2", tm: 3, name: "A", number: "12", top: 1, tod: 0, bot: 0, sum: 0, color: "cA" },
    ];
    cloud.fetchOrdersFromCloud.mockResolvedValueOnce({ success: true, data: cloudOrders });

    await store().hydrateCloud();

    expect(rows()).toEqual([
      { name: "B", number: "34", top: 0, tod: 5, bot: 0, sum: 5 },
      { name: "A", number: "12", top: 11, tod: 0, bot: 0, sum: 11 },
    ]);
    expect(store().total).toBe(16);
    expect(store().isloaded).toBe(true);
  });

  it("hydration keeps local orders when the cloud is empty or the fetch fails", async () => {
    enterViaMainModal({ name: "Local", color: "cL" }, [{ number: "99", price: 1, setType: "บน" }]);
    await store().hydrateCloud();
    expect(rows().map((r) => r.number)).toEqual(["99"]);

    cloud.fetchOrdersFromCloud.mockResolvedValueOnce({ success: false, error: "x" } as never);
    await store().hydrateCloud();
    expect(rows().map((r) => r.number)).toEqual(["99"]);
    expect(store().isloaded).toBe(true);
  });
});
