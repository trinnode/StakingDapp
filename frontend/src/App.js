// Main App component for Stacks Token Staking and Rewards dApp
// Handles wallet connection, staking, unstaking, and reward claiming

import React, { useState, useEffect } from "react";
import { AppConfig, UserSession, showConnect } from "@stacks/connect";
import { StacksTestnet } from "@stacks/network";
import {
  makeContractCall,
  makeContractCallOptions,
  callReadOnlyFunction,
  cvToJSON,
  standardPrincipalCV,
  uintCV,
  PostConditionMode,
} from "@stacks/transactions";
import "./App.css";

// App configuration for Stacks authentication
const appConfig = new AppConfig(["store_write", "publish_data"]);
const userSession = new UserSession({ appConfig });

// Contract details - update these with your deployed contract info
const CONTRACT_ADDRESS = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM"; // Replace with actual deployed address
const CONTRACT_NAME = "staking-rewards";

function App() {
  // State management for user data and UI
  const [userData, setUserData] = useState(null);
  const [stakeAmount, setStakeAmount] = useState("");
  const [userStake, setUserStake] = useState(null);
  const [pendingRewards, setPendingRewards] = useState(0);
  const [contractStats, setContractStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState("");
  const [error, setError] = useState("");

  // Check if user is signed in on component mount
  useEffect(() => {
    if (userSession.isSignInPending()) {
      userSession.handlePendingSignIn().then((userData) => {
        setUserData(userData);
      });
    } else if (userSession.isUserSignedIn()) {
      setUserData(userSession.loadUserData());
    }
  }, []);

  // Fetch user data when user is connected
  useEffect(() => {
    if (userData) {
      fetchUserData();
      fetchContractStats();
      // Set up periodic refresh of data
      const interval = setInterval(() => {
        fetchUserData();
        fetchContractStats();
      }, 10000); // Refresh every 10 seconds
      return () => clearInterval(interval);
    }
  }, [userData]);

  // Connect wallet using Stacks Connect
  const connectWallet = () => {
    showConnect({
      appDetails: {
        name: "Staking Rewards dApp",
        icon: window.location.origin + "/logo192.png",
      },
      redirectTo: "/",
      onFinish: () => {
        window.location.reload();
      },
      userSession,
    });
  };

  // Disconnect wallet and clear user data
  const disconnectWallet = () => {
    userSession.signUserOut("/");
    setUserData(null);
    setUserStake(null);
    setPendingRewards(0);
    setContractStats(null);
  };

  // Fetch current user stake and pending rewards from contract
  const fetchUserData = async () => {
    if (!userData) return;

    try {
      // Get user stake information
      const stakeResult = await callReadOnlyFunction({
        network: new StacksTestnet(),
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: "get-user-stake",
        functionArgs: [
          standardPrincipalCV(userData.profile.stxAddress.testnet),
        ],
        senderAddress: userData.profile.stxAddress.testnet,
      });

      const stakeData = cvToJSON(stakeResult);
      setUserStake(stakeData.value);

      // Get pending rewards if user has stake
      if (stakeData.value) {
        const rewardsResult = await callReadOnlyFunction({
          network: new StacksTestnet(),
          contractAddress: CONTRACT_ADDRESS,
          contractName: CONTRACT_NAME,
          functionName: "calculate-rewards",
          functionArgs: [
            standardPrincipalCV(userData.profile.stxAddress.testnet),
          ],
          senderAddress: userData.profile.stxAddress.testnet,
        });

        const rewardsData = cvToJSON(rewardsResult);
        setPendingRewards(rewardsData.value || 0);
      } else {
        setPendingRewards(0);
      }
    } catch (err) {
      console.error("Error fetching user data:", err);
      setError("Failed to fetch user data");
    }
  };

  // Fetch contract statistics for display
  const fetchContractStats = async () => {
    try {
      const statsResult = await callReadOnlyFunction({
        network: new StacksTestnet(),
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: "get-contract-stats",
        functionArgs: [],
        senderAddress: userData?.profile.stxAddress.testnet || CONTRACT_ADDRESS,
      });

      const statsData = cvToJSON(statsResult);
      setContractStats(statsData.value);
    } catch (err) {
      console.error("Error fetching contract stats:", err);
    }
  };

  // Handle staking STX tokens
  const handleStake = async () => {
    if (!userData || !stakeAmount || parseFloat(stakeAmount) <= 0) {
      setError("Please enter a valid stake amount");
      return;
    }

    setLoading(true);
    setError("");
    setTransactionStatus("Preparing transaction...");

    try {
      const stakeAmountMicroSTX = Math.floor(parseFloat(stakeAmount) * 1000000); // Convert to microSTX

      const functionArgs = [uintCV(stakeAmountMicroSTX)];

      const txOptions = {
        network: new StacksTestnet(),
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: "stake",
        functionArgs,
        senderKey: userData.profile.stxAddress.testnet,
        postConditionMode: PostConditionMode.Allow,
        onFinish: (data) => {
          setTransactionStatus(`Transaction submitted: ${data.txId}`);
          setStakeAmount("");
          // Refresh data after transaction
          setTimeout(() => {
            fetchUserData();
            fetchContractStats();
            setTransactionStatus("");
            setLoading(false);
          }, 5000);
        },
        onCancel: () => {
          setTransactionStatus("Transaction cancelled");
          setLoading(false);
        },
      };

      await makeContractCall(txOptions);
    } catch (err) {
      console.error("Staking error:", err);
      setError(`Staking failed: ${err.message}`);
      setLoading(false);
      setTransactionStatus("");
    }
  };

  // Handle unstaking all tokens and claiming rewards
  const handleUnstake = async () => {
    if (!userData || !userStake) {
      setError("No active stake found");
      return;
    }

    setLoading(true);
    setError("");
    setTransactionStatus("Preparing unstake transaction...");

    try {
      const txOptions = {
        network: new StacksTestnet(),
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: "unstake",
        functionArgs: [],
        senderKey: userData.profile.stxAddress.testnet,
        postConditionMode: PostConditionMode.Allow,
        onFinish: (data) => {
          setTransactionStatus(`Unstake transaction submitted: ${data.txId}`);
          // Refresh data after transaction
          setTimeout(() => {
            fetchUserData();
            fetchContractStats();
            setTransactionStatus("");
            setLoading(false);
          }, 5000);
        },
        onCancel: () => {
          setTransactionStatus("Transaction cancelled");
          setLoading(false);
        },
      };

      await makeContractCall(txOptions);
    } catch (err) {
      console.error("Unstaking error:", err);
      setError(`Unstaking failed: ${err.message}`);
      setLoading(false);
      setTransactionStatus("");
    }
  };

  // Handle claiming rewards without unstaking
  const handleClaimRewards = async () => {
    if (!userData || !userStake || pendingRewards <= 0) {
      setError("No rewards to claim");
      return;
    }

    setLoading(true);
    setError("");
    setTransactionStatus("Preparing claim transaction...");

    try {
      const txOptions = {
        network: new StacksTestnet(),
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: "claim-rewards",
        functionArgs: [],
        senderKey: userData.profile.stxAddress.testnet,
        postConditionMode: PostConditionMode.Allow,
        onFinish: (data) => {
          setTransactionStatus(`Claim transaction submitted: ${data.txId}`);
          // Refresh data after transaction
          setTimeout(() => {
            fetchUserData();
            fetchContractStats();
            setTransactionStatus("");
            setLoading(false);
          }, 5000);
        },
        onCancel: () => {
          setTransactionStatus("Transaction cancelled");
          setLoading(false);
        },
      };

      await makeContractCall(txOptions);
    } catch (err) {
      console.error("Claim rewards error:", err);
      setError(`Claiming rewards failed: ${err.message}`);
      setLoading(false);
      setTransactionStatus("");
    }
  };

  // Format microSTX to STX for display
  const formatSTX = (microSTX) => {
    return microSTX ? (microSTX / 1000000).toFixed(6) : "0.000000";
  };

  return (
    <div className="app">
      {/* Header section */}
      <header className="header">
        <h1>STACKS STAKING REWARDS</h1>
        <p>Stake STX tokens and earn rewards over time</p>
      </header>

      {/* Wallet connection section */}
      <section className="wallet-section">
        {!userData ? (
          <div>
            <p>Connect your Stacks wallet to start staking</p>
            <button className="connect-button" onClick={connectWallet}>
              CONNECT WALLET
            </button>
          </div>
        ) : (
          <div>
            <div className="wallet-info">
              <p>Connected: {userData.profile.stxAddress.testnet}</p>
              <button className="connect-button" onClick={disconnectWallet}>
                DISCONNECT
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Main content - only show when wallet is connected */}
      {userData && (
        <div className="main-content">
          {/* Staking section */}
          <div className="card">
            <h2>STAKE TOKENS</h2>
            <div className="form-group">
              <label>Amount to Stake (STX):</label>
              <input
                type="number"
                step="0.000001"
                min="0"
                value={stakeAmount}
                onChange={(e) => setStakeAmount(e.target.value)}
                placeholder="Enter amount in STX"
                disabled={loading}
              />
            </div>
            <button
              className={`button-primary ${loading ? "button-disabled" : ""}`}
              onClick={handleStake}
              disabled={loading || !stakeAmount}
            >
              {loading ? <span className="loading"></span> : "STAKE TOKENS"}
            </button>
          </div>

          {/* User stats section */}
          <div className="card">
            <h2>YOUR STAKE</h2>
            <div className="stats-grid">
              <div className="stat-item">
                <div className="stat-label">Staked Amount</div>
                <div className="stat-value">
                  {formatSTX(userStake?.amount)} STX
                </div>
              </div>
              <div className="stat-item">
                <div className="stat-label">Pending Rewards</div>
                <div className="stat-value">
                  {formatSTX(pendingRewards)} STX
                </div>
              </div>
            </div>

            {userStake && (
              <div>
                <button
                  className={`button-secondary ${
                    loading ? "button-disabled" : ""
                  }`}
                  onClick={handleClaimRewards}
                  disabled={loading || pendingRewards <= 0}
                >
                  {loading ? (
                    <span className="loading"></span>
                  ) : (
                    "CLAIM REWARDS"
                  )}
                </button>
                <button
                  className={`button-secondary ${
                    loading ? "button-disabled" : ""
                  }`}
                  onClick={handleUnstake}
                  disabled={loading}
                >
                  {loading ? <span className="loading"></span> : "UNSTAKE ALL"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Contract statistics */}
      {userData && contractStats && (
        <div className="card">
          <h2>CONTRACT STATISTICS</h2>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-label">Total Staked</div>
              <div className="stat-value">
                {formatSTX(contractStats["total-staked"])} STX
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Reward Rate</div>
              <div className="stat-value">
                {(contractStats["reward-rate"] / 100).toFixed(2)}%
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Contract Balance</div>
              <div className="stat-value">
                {formatSTX(contractStats["contract-balance"])} STX
              </div>
            </div>
            <div className="stat-item">
              <div className="stat-label">Contract Status</div>
              <div className="stat-value">
                {contractStats["contract-active"] ? "ACTIVE" : "INACTIVE"}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Transaction status display */}
      {transactionStatus && (
        <div className="transaction-status status-pending">
          <p>{transactionStatus}</p>
        </div>
      )}

      {/* Error message display */}
      {error && (
        <div className="error-message">
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}

export default App;
