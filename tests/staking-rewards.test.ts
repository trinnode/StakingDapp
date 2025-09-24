import { describe, expect, it } from "vitest";
import { Cl } from "@stacks/transactions";

const accounts = simnet.getAccounts();
const address1 = accounts.get("wallet_1")!;

/*
  The test below is an example. To learn more, read the testing documentation here:
  https://docs.hiro.so/stacks/clarinet-js-sdk
*/

describe("staking-rewards contract", () => {
  it("ensures simnet is well initialized", () => {
    expect(simnet.blockHeight).toBeDefined();
  });

  it("allows users to stake tokens", () => {
    const stakeAmount = 1000;
    const stakeCall = simnet.callPublicFn(
      "staking-rewards",
      "stake",
      [Cl.uint(stakeAmount)],
      address1
    );
    expect(stakeCall.result).toBeOk(Cl.uint(stakeAmount));
  });

  it("calculates rewards correctly", () => {
    const stakeAmount = 10000;

    // Stake tokens
    const stakeCall = simnet.callPublicFn(
      "staking-rewards",
      "stake",
      [Cl.uint(stakeAmount)],
      address1
    );
    expect(stakeCall.result).toBeOk(Cl.uint(stakeAmount));

    // Mine some blocks to generate rewards
    simnet.mineEmptyBlocks(10);

    // Check calculated rewards
    const rewardsCall = simnet.callReadOnlyFn(
      "staking-rewards",
      "calculate-rewards",
      [Cl.principal(address1)],
      address1
    );
    expect(rewardsCall.result).toBeOk(Cl.uint(1000)); // 10000 * 100 / 10000 * 10 blocks = 1000
  });

  it("allows users to unstake tokens", () => {
    const stakeAmount = 5000;

    // First stake
    const stakeCall = simnet.callPublicFn(
      "staking-rewards",
      "stake",
      [Cl.uint(stakeAmount)],
      address1
    );
    expect(stakeCall.result).toBeOk(Cl.uint(stakeAmount));

    // Mine blocks for rewards
    simnet.mineEmptyBlocks(5);

    // Unstake
    const unstakeCall = simnet.callPublicFn(
      "staking-rewards",
      "unstake",
      [],
      address1
    );
    expect(unstakeCall.result).toBeOk();

    // Verify stake is removed
    const stakeCheck = simnet.callReadOnlyFn(
      "staking-rewards",
      "get-user-stake",
      [Cl.principal(address1)],
      address1
    );
    expect(stakeCheck.result).toBeNone();
  });

  it("prevents double staking", () => {
    const stakeAmount = 1000;

    // First stake should succeed
    const firstStake = simnet.callPublicFn(
      "staking-rewards",
      "stake",
      [Cl.uint(stakeAmount)],
      address1
    );
    expect(firstStake.result).toBeOk(Cl.uint(stakeAmount));

    // Second stake should fail
    const secondStake = simnet.callPublicFn(
      "staking-rewards",
      "stake",
      [Cl.uint(500)],
      address1
    );
    expect(secondStake.result).toBeErr(Cl.uint(104)); // ERR-ALREADY-STAKED
  });

  it("prevents staking zero amount", () => {
    const stakeCall = simnet.callPublicFn(
      "staking-rewards",
      "stake",
      [Cl.uint(0)],
      address1
    );
    expect(stakeCall.result).toBeErr(Cl.uint(101)); // ERR-INVALID-AMOUNT
  });
});
