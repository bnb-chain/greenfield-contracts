import {HardhatUserConfig} from "hardhat/config";
import "@nomicfoundation/hardhat-toolbox";
import 'dotenv/config';

const {DeployerPrivateKey, RelayerPrivateKey, BSC_MN, OP_MN} = process.env;
const deployerAccounts = DeployerPrivateKey ? [DeployerPrivateKey] : [];
const testRpcUrl = process.env.RPC_TEST || "http://127.0.0.1:8545";
const localRpcUrl = process.env.BSC_LOCAL || "http://127.0.0.1:8545";

function developmentAccounts(url: string): string[] | "remote" {
    if (DeployerPrivateKey) {
        return RelayerPrivateKey ? [DeployerPrivateKey, RelayerPrivateKey] : deployerAccounts;
    }
    // Use unlocked Anvil accounts only on loopback and never use a relayer as deployer.
    const loopback = /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:[/?#]|$)/i;
    return !RelayerPrivateKey && loopback.test(url) ? "remote" : [];
}

const config: HardhatUserConfig = {
    solidity: {
        compilers: [
            {
                version: "0.8.17",
                settings: {
                    optimizer: {
                        enabled: true,
                        runs: 200
                    }
                }
            }
        ]
    },

    networks: {
        'test': {
            url: testRpcUrl,
            accounts: developmentAccounts(testRpcUrl),
        },
        'local': {
            url: localRpcUrl,
            accounts: developmentAccounts(localRpcUrl),
            gasPrice: 10 * 1e9
        },
        'bsc-testnet': {
            url: process.env.BSC_TESTNET_RPC || 'https://data-seed-prebsc-1-s1.binance.org:8545/',
            accounts: deployerAccounts,
            gasPrice: 10e9,
        },
        'bsc': {
            url: process.env.BSC_RPC || 'https://bsc-dataseed1.binance.org',
            accounts: BSC_MN ? {mnemonic: BSC_MN} : [],
            gasPrice: 3.1 * 1e9
        },
        'goerli': {
            url: process.env.GOERLI_RPC || 'https://rpc.ankr.com/eth_goerli',
            accounts: deployerAccounts
        },
        'opbnb': {
            url: 'https://opbnb-mainnet-rpc.bnbchain.org',
            accounts: OP_MN ? {mnemonic: OP_MN} : [],
            gasPrice: 1e8,
        },
        'opbnb-testnet': {
            url: 'https://opbnb-testnet-rpc.bnbchain.org',
            accounts: OP_MN ? {mnemonic: OP_MN} : [],
            gasPrice: 1e8,
        },
    },
    etherscan: {
        apiKey: {
            // opBNB: process.env.OPBNB_API_KEY || '',
            opBNB: process.env.OPBNB_BSCSCAN_APIKEY || '',
            opBNBTestnet: process.env.OPBNB_BSCSCAN_APIKEY || '',

            bsc: process.env.BSCSCAN_APIKEY || '',
            bscTestnet: process.env.BSCSCAN_APIKEY || '',
        },
        customChains: [
            {
                network: "opBNB",
                chainId: 204, // opBNB Mainnet
                urls: {
                    apiURL: `https://api-opbnb.bscscan.com/api`,  // opBNB Mainnet
                    browserURL: "https://opbnb.bscscan.com",  // opBNB mainnet
                },
            },
            {
                network: "opBNBTestnet",
                chainId: 5611, // opBNB Testnet
                urls: {
                    apiURL: `https://api-opbnb-testnet.bscscan.com/api`,  // opBNB Testnet
                    browserURL: "https://opbnb-testnet.bscscan.com/",  // opBNB Testnet
                },
            },
        ],
    },

};

export default config;
