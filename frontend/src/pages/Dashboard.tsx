import { useWalletClient } from "wagmi";
import { parseAbi, encodeFunctionData, parseEther, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { avalanche } from "viem/chains";
import { createSmartAccountClient, PaymasterMode } from "@0xgasless/smart-account";
import { CONTRACT_ADDRESSES } from "../config/contracts";
import { TokenFactoryABI } from "../abi";

export const useTokenService = () => {
  const { data: walletClient } = useWalletClient();

  if (!walletClient) throw new Error("Wallet not connected");

  // Create a 0xGasless smart wallet
  const getSmartWallet = async () => {
    const account = privateKeyToAccount(process.env.PRIVATE_KEY);
    const walletClient = createWalletClient({
      account,
      chain: avalanche,
      transport: http(process.env.RPC_URL),
    });

    return createSmartAccountClient({
      signer: walletClient,
      chainId: avalanche.id,
      bundlerUrl: "https://bundler.0xgasless.com/43114",
      paymasterUrl: `https://paymaster.0xgasless.com/v1/43114/rpc/${process.env.API_KEY}`,
    });
  };

  const sendGaslessTx = async (functionName: string, args: any[]) => {
    const smartWallet = await getSmartWallet();
    const abi = parseAbi([
      "function createMemeToken(string name, string symbol, string imageUrl, string description)",
      "function buyMemeToken(address tokenAddress, uint256 amount)",
      "function sellMemeToken(address tokenAddress, uint256 amount)",
    ]);

    // Convert numeric amounts to BigInt for ViEM
    const encodedArgs = args.map(arg => (typeof arg === "string" && !isNaN(Number(arg)) ? parseEther(arg) : arg));

    const tx = {
      to: CONTRACT_ADDRESSES.TOKEN_FACTORY,
      data: encodeFunctionData({
        abi,
        functionName,
        args: encodedArgs,
      }),
      value: 0n,
    };

    const userOpResponse = await smartWallet.sendTransaction(tx, {
      paymasterServiceData: { mode: PaymasterMode.SPONSORED },
    });

    // Wait for transaction hash
    let transactionHash = null;
    try {
      const txResponse = await userOpResponse.waitForTxHash();
      transactionHash = txResponse.transactionHash;
    } catch {
      transactionHash = userOpResponse.transactionHash || null;
    }

    // Wait for receipt
    let receipt = null;
    if (transactionHash) {
      try {
        receipt = await userOpResponse.wait({ timeout: 30000 });
      } catch {
        // optional fallback: fetch from RPC
        try {
          const rpcResp = await fetch(process.env.RPC_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              jsonrpc: "2.0",
              id: 1,
              method: "eth_getTransactionReceipt",
              params: [transactionHash],
            }),
          });
          const data = await rpcResp.json();
          receipt = data.result || null;
        } catch {}
      }
    }

    return { transactionHash, userOpHash: userOpResponse.userOpHash, receipt };
  };

  const createToken = async (name: string, symbol: string, imageUrl: string, description: string) => {
    return await sendGaslessTx("createMemeToken", [name, symbol, imageUrl, description]);
  };

  const buyToken = async (tokenAddress: string, amount: string) => {
    return await sendGaslessTx("buyMemeToken", [tokenAddress, amount]);
  };

  const sellToken = async (tokenAddress: string, amount: string) => {
    return await sendGaslessTx("sellMemeToken", [tokenAddress, amount]);
  };

  return {
    createToken,
    buyToken,
    sellToken,
  };
};
