// Tests for the order store. They drive the store through the same action
// sequences the UI uses. Written at commit b9ca85d to pin the original
// behavior; the tests for bugs B1, B2, B4, B5, B7 and B9 were changed in
// Milestone 2 to the fixed behavior approved by the owner on 2026-12-16
// (see docs/audit/BUSINESS_LOGIC_MAP.md §8).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { migrateMainStore, useMainStore } from "./useMainStore";
import type { Order, SummaryOrder } from "@/types/order";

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
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "567", price: 1, setType: "บน+ล่าง+โต๊ด" }]);

    expect(rows()).toEqual([
      { name: "A", number: "12", top: 10, tod: 0, bot: 0, sum: 0 },
      { name: "A", number: "567", top: 1, tod: 1, bot: 1, sum: 13 },
      { name: "B", number: "34", top: 20, tod: 0, bot: 20, sum: 40 },
    ]);
    expect(store().summaryOrders.map(({ name, number, top, tod, bot, sum, isPaid }) => ({ name, number, top, tod, bot, sum, isPaid }))).toEqual([
      { name: "A", number: "12 567", top: 11, tod: 1, bot: 1, sum: 13, isPaid: false },
      { name: "B", number: "34", top: 20, tod: 0, bot: 20, sum: 40, isPaid: false },
    ]);
    expect(store().total).toBe(53);
    expect(store().currentAmount).toBe(0);
    expect(store().uniqOrder.map((o) => o.name)).toEqual(["A", "B"]);
  });

  it("treats the same name as the same customer whatever colour the form had (owner's decision)", () => {
    enterViaMainModal({ name: "A", color: "c1" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "A", color: "c2" }, [
      { number: "12", price: 10, setType: "บน" },
      { number: "34", price: 5, setType: "ล่าง" },
    ]);
    expect(store().orders.map(({ name, number, top, bot, color }) => ({ name, number, top, bot, color }))).toEqual([
      { name: "A", number: "12", top: 20, bot: 0, color: "c1" },
      { name: "A", number: "34", top: 0, bot: 5, color: "c1" },
    ]);
    expect(store().summaryOrders).toHaveLength(1);
    expect(store().uniqOrder).toHaveLength(1);
    expect(store().total).toBe(25);
  });

  it("ignores spaces around a name", () => {
    enterViaMainModal({ name: "A", color: "c1" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: " A ", color: "c2" }, [{ number: "34", price: 10, setType: "บน" }]);
    expect(store().summaryOrders.map((s) => [s.name, s.sum])).toEqual([["A", 20]]);
  });

  it("previews a returning customer's orders in that customer's colour", () => {
    enterViaMainModal({ name: "A", color: "c1" }, [{ number: "12", price: 10, setType: "บน" }]);
    store().editNewOrder({ name: "A", color: "fresh", number: "34" });
    expect(store().previewOrder.map((o) => o.color)).toEqual(["c1"]);
  });

  it("fixed (bug B4): the main modal refuses an order without a name", () => {
    enterViaMainModal({ name: "", color: "c0" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "   ", color: "c0" }, [{ number: "12", price: 10, setType: "บน" }]);
    expect(store().orders).toEqual([]);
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

});

describe("per-customer modal (แก้ไข)", () => {
  /** Same calls UserOrdersConfig makes when it opens for a customer. */
  function openCustomerModal(name: string, color: string) {
    store().makePreviewOrderForUser(store().newOrders.setType || "บน", Date.now(), color);
    store().clearPreviewOrder();
    store().editNewOrder({ name, color });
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

  it("fixed (bug B1): a cleared or zero price is refused", () => {
    openCustomerModal("A", "cA");
    store().editNewOrder({ setType: "บน", number: "12", price: parseInt("") });
    store().addOrderForUser();
    store().editNewOrder({ price: 0 });
    store().addOrderForUser();
    expect(store().orders).toEqual([]);
  });

  it("fixed (bug B2): typing then deleting the number adds nothing", () => {
    openCustomerModal("A", "cA");
    store().editNewOrder({ setType: "บน", price: 10 });
    store().editNewOrder({ number: "1" });
    store().editNewOrder({ number: "" });
    store().addOrderForUser();
    expect(store().orders).toEqual([]);
  });

  it("fixed (bug B3): a 1-digit, 4-digit or non-numeric number is refused in both modals", () => {
    for (const number of ["1", "1234", "1a", "a1", " 12"]) {
      openCustomerModal("A", "cA");
      store().editNewOrder({ setType: "บน", price: 10, number });
      store().addOrderForUser();
      enterViaMainModal({ name: "A", color: "cA" }, [{ number, price: 10, setType: "บน" }]);
    }
    expect(store().orders).toEqual([]);
  });

  it("fixed (bug B7): 2-digit numbers cannot be bought as โต๊ด; 3-digit numbers can", () => {
    for (const setType of ["โต๊ด", "บน+โต๊ด", "บน+ล่าง+โต๊ด", "ชุด (โต๊ด)", "ชุด (บน+โต๊ด)"]) {
      enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType }]);
    }
    expect(store().orders).toEqual([]);
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "123", price: 10, setType: "บน+โต๊ด" }]);
    expect(rows()).toEqual([{ name: "A", number: "123", top: 10, tod: 10, bot: 0, sum: 20 }]);
  });

  it("fixed (bug B9): orders added for a customer always join that customer", () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "B", color: "cB" }, [{ number: "34", price: 10, setType: "บน" }]);
    // the old modal sequence, which left the form on B's colour
    store().makePreviewOrderForUser("บน", Date.now(), "cA");
    store().clearPreviewOrder();
    store().editNewOrder({ name: "A" });
    store().editNewOrder({ number: "56" });
    store().addOrderForUser();

    expect(store().orders.find((o) => o.number === "56")).toMatchObject({ name: "A", color: "cA" });
    expect(store().summaryOrders.filter((s) => s.name === "A")).toHaveLength(1);
  });
});

describe("editing and deleting with undo (Milestone 4)", () => {
  const setup = () =>
    enterViaMainModal({ name: "A", color: "cA" }, [
      { number: "123", price: 20, setType: "บน+โต๊ด" },
      { number: "45", price: 10, setType: "ล่าง" },
    ]);

  it("changes one order's amounts in place and recomputes totals", () => {
    setup();
    const id = store().orders[0].id;
    expect(store().updateOrderAmounts(id, { top: 50, tod: 0, bot: 5 })).toBe(true);
    expect(rows()).toEqual([
      { name: "A", number: "123", top: 50, tod: 0, bot: 5, sum: 0 },
      { name: "A", number: "45", top: 0, tod: 0, bot: 10, sum: 65 },
    ]);
    expect(store().orders[0].id).toBe(id);
    expect(store().total).toBe(65);
  });

  it("refuses invalid amounts and leaves the order alone", () => {
    setup();
    const [three, two] = store().orders;
    expect(store().updateOrderAmounts(three.id, { top: 0, tod: 0, bot: 0 })).toBe(false);
    expect(store().updateOrderAmounts(two.id, { top: 0, tod: 5, bot: 10 })).toBe(false);
    expect(store().updateOrderAmounts("nope", { top: 1, tod: 0, bot: 0 })).toBe(false);
    expect(store().total).toBe(50);
  });

  it("undo of an edit puts the old amounts back even when the check would refuse them", () => {
    setup();
    const two = store().orders[1];
    // an old 2-digit row with โต๊ด, saved before the rule existed
    useMainStore.setState({ orders: store().orders.map((o) => (o.id === two.id ? { ...o, tod: 30 } : o)) });
    expect(store().updateOrderAmounts(two.id, { top: 0, tod: 10, bot: 10 })).toBe(true);
    expect(store().updateOrderAmounts(two.id, { top: 0, tod: 30, bot: 10 })).toBe(false);
    expect(store().updateOrderAmounts(two.id, { top: 0, tod: 30, bot: 10 }, true)).toBe(true);
    expect(store().orders[1]).toMatchObject({ tod: 30, bot: 10 });
  });

  it("delete then undo restores the row, its place and the totals", () => {
    setup();
    const before = rows();
    const removed = store().removeOrder(store().orders[0].id)!;
    expect(store().total).toBe(10);
    store().restoreOrders(removed);
    expect(rows()).toEqual(before);
    expect(store().total).toBe(50);
  });

  it("undo brings back a paid mark that deleting the customer's last order dropped", () => {
    enterViaMainModal({ name: "B", color: "cB" }, [{ number: "77", price: 30, setType: "บน" }]);
    store().onPaidOrder(true, store().summaryOrders[0].id);
    const removed = store().removeOrder(store().orders[0].id)!;
    expect(store().paidCustomers).toEqual([]);
    store().restoreOrders(removed);
    expect(store().paidCustomers).toEqual(["B"]);
    expect(store().currentAmount).toBe(30);
  });

  it("undo after the same number was entered again adds the amounts together", () => {
    setup();
    const removed = store().removeOrder(store().orders[1].id)!;
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "45", price: 5, setType: "ล่าง" }]);
    store().restoreOrders(removed);
    expect(store().orders.filter((o) => o.number === "45")).toHaveLength(1);
    expect(store().total).toBe(55);
  });
});

describe("customer actions (Milestone 5)", () => {
  const setup = () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "B", color: "cB" }, [
      { number: "123", price: 20, setType: "บน+โต๊ด" },
      { number: "45", price: 10, setType: "ล่าง" },
    ]);
    enterViaMainModal({ name: "C", color: "cC" }, [{ number: "99", price: 5, setType: "บน" }]);
  };

  it("deletes all of one customer's orders and leaves the others", () => {
    setup();
    const removed = store().removeCustomerOrders("B")!;
    expect(removed.orders.map((o) => o.number)).toEqual(["123", "45"]);
    expect(rows().map((r) => r.name)).toEqual(["A", "C"]);
    expect(store().total).toBe(15);
    expect(store().summaryOrders.map((s) => s.name)).toEqual(["A", "C"]);
  });

  it("undo puts the customer back in the same place with the same totals and paid mark", () => {
    setup();
    store().setCustomerPaid("B", true);
    const before = rows();
    const removed = store().removeCustomerOrders("B")!;
    expect(store().paidCustomers).toEqual([]);
    store().restoreOrders(removed);
    expect(rows()).toEqual(before);
    expect(store().paidCustomers).toEqual(["B"]);
    expect(store().total).toBe(65);
    expect(store().currentAmount).toBe(50);
  });

  it("does nothing for a name with no orders", () => {
    setup();
    expect(store().removeCustomerOrders("Z")).toBeNull();
    expect(store().total).toBe(65);
  });

  it("marks a customer paid and unpaid by name, like the summary page toggle", () => {
    setup();
    store().setCustomerPaid("A", true);
    expect(store().paidCustomers).toEqual(["A"]);
    expect(store().summaryOrders.find((s) => s.name === "A")!.isPaid).toBe(true);
    expect(store().currentAmount).toBe(10);
    store().setCustomerPaid("A", false);
    expect(store().paidCustomers).toEqual([]);
    expect(store().currentAmount).toBe(0);
    store().setCustomerPaid("Z", true);
    expect(store().paidCustomers).toEqual([]);
  });
});

describe("renaming a customer", () => {
  it("renames the whole customer, keeps paid status, and follows the active filter", () => {
    enterViaMainModal({ name: "A", color: "c1" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "A", color: "c2" }, [{ number: "34", price: 10, setType: "บน" }]);
    const first = store().summaryOrders[0];
    store().onPaidOrder(true, first.id);
    store().changeKeyword("A");

    store().updateCustomerName("A", "Z", "c1");

    expect(store().orders.map((o) => `${o.name}/${o.color}`)).toEqual(["Z/c1", "Z/c1"]);
    expect(store().summaryOrders.find((s) => s.name === "Z")).toMatchObject({ id: first.id, isPaid: true });
    expect(store().filterKeyword).toBe("Z");
    expect(store().currentAmount).toBe(20);
  });

  it("renaming onto an existing name merges the customers; the result is paid only if both were", () => {
    enterViaMainModal({ name: "A", color: "cA" }, [{ number: "12", price: 10, setType: "บน" }]);
    enterViaMainModal({ name: "B", color: "cB" }, [{ number: "12", price: 5, setType: "บน" }]);
    enterViaMainModal({ name: "C", color: "cC" }, [{ number: "99", price: 1, setType: "บน" }]);
    const [a, , c] = store().summaryOrders;
    store().onPaidOrder(true, a.id);
    store().onPaidOrder(true, c.id);

    store().updateCustomerName("B", "A");

    expect(rows()).toEqual([
      { name: "A", number: "12", top: 15, tod: 0, bot: 0, sum: 15 },
      { name: "C", number: "99", top: 1, tod: 0, bot: 0, sum: 1 },
    ]);
    expect(store().orders[0].color).toBe("cA");
    expect(store().summaryOrders.map((s) => [s.name, s.isPaid])).toEqual([["A", false], ["C", true]]);
    expect(store().currentAmount).toBe(1);
  });

  it("ignores an empty or unchanged name", () => {
    enterViaMainModal({ name: "A", color: "c1" }, [{ number: "12", price: 10, setType: "บน" }]);
    store().updateCustomerName("A", "", "c1");
    store().updateCustomerName("A", "A", "c1");
    expect(store().orders[0].name).toBe("A");
  });
});

describe("upgrading data saved by the previous version (persist v0 → v1)", () => {
  const order = (o: Partial<Order>): Order => ({
    id: "id", tm: 1, name: "A", number: "12", top: 0, tod: 0, bot: 0, sum: 0, color: "c", ...o,
  });
  const summary = (name: string, isPaid: boolean): SummaryOrder =>
    ({ id: name, name, number: "", top: 0, tod: 0, bot: 0, sum: 0, isPaid });

  it("merges same-name customers, names empty ones, zeroes NaN and moves paid marks to names", () => {
    const migrated = migrateMainStore({
      orders: [
        order({ id: "1", tm: 1, name: "A", number: "12", top: 10, color: "c1" }),
        order({ id: "2", tm: 2, name: "A", number: "12", top: 5, color: "c2" }),
        order({ id: "3", tm: 3, name: "", number: "34", bot: NaN, tod: 4, color: "c0" }),
        order({ id: "4", tm: 4, name: "B", number: "56", top: 1, color: "cB" }),
      ],
      summaryOrders: [summary("A", true), summary("A", false), summary("B", true)],
      filterKeyword: "ทั้งหมด",
    }, 0);

    expect(migrated.orders!.map(({ id, name, number, top, tod, bot, color }) => ({ id, name, number, top, tod, bot, color }))).toEqual([
      { id: "1", name: "A", number: "12", top: 15, tod: 0, bot: 0, color: "c1" },
      { id: "3", name: "ไม่ระบุชื่อ", number: "34", top: 0, tod: 4, bot: 0, color: "c0" },
      { id: "4", name: "B", number: "56", top: 1, tod: 0, bot: 0, color: "cB" },
    ]);
    expect(migrated.paidCustomers).toEqual(["B"]);
    expect(migrated.uniqOrder!.map((o) => o.name)).toEqual(["A", "ไม่ระบุชื่อ", "B"]);
    expect(migrated.filterKeyword).toBe("ทั้งหมด");
  });

  it("leaves state from the current version alone", () => {
    const state = { orders: [order({ name: "" })], paidCustomers: [] };
    expect(migrateMainStore(state, 1)).toBe(state);
  });

  it("copes with missing fields", () => {
    expect(migrateMainStore(undefined, 0)).toMatchObject({ orders: [], uniqOrder: [], paidCustomers: [] });
  });
});
