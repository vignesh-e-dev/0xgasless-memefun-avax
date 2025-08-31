import React, { useState, useEffect } from "react";
import { useTokenService } from "../services/tokenService";

const Launch = () => {
  const { createToken, getTokens, getWalletBalance } = useTokenService();
  const [name, setName] = useState("");
  const [symbol, setSymbol] = useState("");
  const [desc, setDesc] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [tokens, setTokens] = useState<any[]>([]);
  const [walletBalance, setWalletBalance] = useState(0);

  // Fetch wallet balance on mount
  useEffect(() => {
    const fetchBalance = async () => {
      try {
        const balance = await getWalletBalance(); // 0xGasless wallet balance
        setWalletBalance(balance);
      } catch (err) {
        console.error("Failed to fetch wallet balance:", err);
      }
    };
    fetchBalance();
  }, [getWalletBalance]);

  // Fetch tokens user created
  useEffect(() => {
    const fetchTokens = async () => {
      try {
        const t = await getTokens();
        setTokens(t);
      } catch (err) {
        console.error("Failed to fetch tokens:", err);
      }
    };
    fetchTokens();
  }, [getTokens]);

  const handleSubmit = async () => {
    if (!name || !symbol || !desc) return;

    setIsLoading(true);
    try {
      // ✅ Gasless create token
      const result = await createToken(name, symbol, "https://via.placeholder.com/256", desc);

      // Add new token to local state
      setTokens(prev => [
        ...prev,
        {
          name,
          symbol,
          address: result.contractAddress || "N/A",
          hash: result.transactionHash || "N/A",
          totalSupply: 0, // optional, fetch later from contract
        },
      ]);

      setName("");
      setSymbol("");
      setDesc("");
    } catch (err) {
      console.error("Token creation failed:", err);
      alert("Failed to create token (check console)");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-10 p-6 bg-white/5 backdrop-blur-md rounded-2xl shadow-lg">
      <h1 className="text-3xl font-bold text-center mb-6 bg-gradient-to-r from-purple-400 to-pink-500 text-transparent bg-clip-text">
        Launch Your Token with 0xGasless
      </h1>

      <p className="text-gray-300 text-center mb-6">
        Wallet Balance: <span className="text-purple-400 font-semibold">{walletBalance.toFixed(2)} AVAX</span>
      </p>

      <div className="space-y-4">
        <input
          type="text"
          placeholder="Token Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full p-3 rounded-lg bg-purple-900/20 text-gray-200 placeholder-gray-400 border border-purple-500/20 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        />
        <input
          type="text"
          placeholder="Token Symbol"
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          className="w-full p-3 rounded-lg bg-purple-900/20 text-gray-200 placeholder-gray-400 border border-purple-500/20 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        />
        <input
          type="text"
          placeholder="Description"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          className="w-full p-3 rounded-lg bg-purple-900/20 text-gray-200 placeholder-gray-400 border border-purple-500/20 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
        />
        <button
          onClick={handleSubmit}
          disabled={isLoading}
          className={`w-full py-3 mt-2 rounded-lg text-white font-semibold transition-all duration-200
            ${isLoading
              ? "bg-purple-500/50 cursor-not-allowed"
              : "bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600"
            }`}
        >
          {isLoading ? "Creating..." : "Create Token"}
        </button>
      </div>

      {tokens.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xl font-semibold text-gray-200 mb-4">Created Tokens</h2>
          <ul className="space-y-3">
            {tokens.map((t: any) => (
              <li
                key={t.address}
                className="flex flex-col p-4 bg-purple-900/20 rounded-lg border border-purple-500/20"
              >
                <div className="flex justify-between items-center mb-2">
                  <p className="font-medium text-gray-200">{t.name} ({t.symbol})</p>
                  <span className="text-gray-400 text-sm">Balance: {t.totalSupply}</span>
                </div>
                <p className="text-sm text-gray-400">Tx Hash: <span className="text-purple-400">{t.hash}...</span></p>
                <p className="text-sm text-gray-400">Contract Address: <span className="text-purple-400">{t.address}...</span></p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default Launch;
