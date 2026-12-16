// @ts-nocheck
// VERBATIM copy of the prize logic in src/app/payment/page.tsx at commit b9ca85d
// (lines 58-132 and 138-159), wrapped in a function. Generated with `git show`.
// It is a frozen reference for the differential tests in src/domain/prize.test.ts.
// Do not edit or "fix" it.
export function legacyPrize(orders, top2digit, bot2digit, top3digit, bot3digit1, bot3digit2, rewards, HPNumbers) {
  function nPermute(arr: string[]) {
    var result: string[] = []
    function permutation(arr: string[], currentSize: number) {
      if (currentSize == 1) {
        result.push(arr.join(""));
        return;
      }

      for (let i = 0; i < currentSize; i++) {
        permutation(arr, currentSize - 1);
        if (currentSize % 2 == 1) {
          let temp = arr[0];
          arr[0] = arr[currentSize - 1];
          arr[currentSize - 1] = temp;
        } else {
          let temp = arr[i];
          arr[i] = arr[currentSize - 1];
          arr[currentSize - 1] = temp;
        }
      }
    }
    permutation(arr, arr.length)
    return [...new Set(result)]
  }

  const winOrders = orders?.map((el: any) => {
    // ... winOrders logic remains the same ...
    var winInfo = { win: false, buyAmountLabel: ``, rewardPrice: 0, halfPayRate: false }
    var check_result = { ...el }
    const setNumbers = nPermute([...el?.number])

    var temp_hpNumbers = [...(HPNumbers?.threeDigit?.[1]?.split(" ") || []), ...(HPNumbers?.twoDigit?.[1]?.split(" ") || [])]
    const hpNumbers = temp_hpNumbers.map(hp_n => nPermute([...hp_n])).flat()
    const payRate = hpNumbers.includes(el?.number) ? 0.5 : 1

    if (el?.top > 0 && el?.number == top2digit) {
      winInfo = {
        win: true, buyAmountLabel: `${winInfo?.buyAmountLabel} (บน) ${el?.top}`,
        rewardPrice: el?.top * (payRate * parseInt(rewards?.top2Digit)) + winInfo?.rewardPrice,
        halfPayRate: payRate == 0.5
      }
    }
    if (el?.bot > 0 && el?.number == bot2digit) {
      winInfo = {
        win: true, buyAmountLabel: `${winInfo?.buyAmountLabel} (ล่าง) ${el?.bot}`,
        rewardPrice: el?.bot * (payRate * parseInt(rewards?.top2Digit)) + winInfo?.rewardPrice,
        halfPayRate: payRate == 0.5
      }
    }
    if (el?.top > 0 && el?.number == top3digit) {
      winInfo = {
        win: true, buyAmountLabel: `${winInfo?.buyAmountLabel} (บน) ${el?.top}`,
        rewardPrice: el?.top * (payRate * parseInt(rewards?.topThreeDigit)) + winInfo?.rewardPrice,
        halfPayRate: payRate == 0.5
      }
    }
    if (el?.bot > 0 && (el?.number == bot3digit1 || el?.number == bot3digit2)) {
      winInfo = {
        win: true, buyAmountLabel: `${winInfo?.buyAmountLabel} (ล่าง) ${el?.bot}`,
        rewardPrice: el?.bot * (payRate * parseInt(rewards?.botThreeDigit)) + winInfo?.rewardPrice,
        halfPayRate: payRate == 0.5
      }
    }
    if (el?.tod > 0 && setNumbers.includes(top3digit)) {
      const payRateTod = setNumbers.filter(num => hpNumbers.includes(num)).length > 0 ? 0.5 : 1
      winInfo = {
        win: true, buyAmountLabel: `${winInfo?.buyAmountLabel} (โต๊ด) ${el?.tod}`,
        rewardPrice: el?.tod * (payRateTod * parseInt(rewards?.todThreeDigit)) + winInfo?.rewardPrice,
        halfPayRate: payRateTod == 0.5
      }
    }
    return { ...check_result, ...winInfo }
  }).filter((el: any) => el?.win)

  const totalReward = winOrders?.reduce((acc: number, obj: any) => acc + (obj.rewardPrice || 0), 0) || 0
  // Group winOrders by customer for the new table design
  const groupedWinners = winOrders?.reduce((acc: any[], current: any) => {
    const existing = acc.find(item => item.name === current.name);
    if (existing) {
      existing.rewardPrice += current.rewardPrice;
      // Unique winning numbers
      const nums = existing.number.split(" ");
      if (!nums.includes(current.number)) {
        existing.number += ` ${current.number}`;
      }
      existing.details.push(current);
    } else {
      acc.push({
        name: current.name,
        number: current.number,
        rewardPrice: current.rewardPrice,
        sum: current.rewardPrice, // For congrats slip
        details: [current]
      });
    }
    return acc;
  }, []);
  return { winOrders, totalReward, groupedWinners }
}
