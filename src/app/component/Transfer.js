"use client";
import { useEffect ,useState} from "react";
import Link from "next/link";
import { parseUnits , Contract } from "ethers";
import styles from "./transfer.module.css";
import { formatWeiAmount } from "../utils";
import blockchain from "../blockchain.json";

export default function Transfer({provider,wallet,chain,nativeAsset,transfer,setShowTranferModal}){ 
    const [txCostEth,setTxCostEth]=useState(undefined);// in Wei
    const [txCostUSD,setTxCostUSD]=useState(undefined);// in USD
    const [sending,setSending]=useState(undefined);
    const [txHash,setTxHash]=useState(undefined);
    const [error,setError]=useState(undefined);

    useEffect(() => {
        const init=async()=>{
            let estimateGas;

            if (!transfer.asset.address){
                //native asset 
                const txRequest={
                    from:wallet.address,
                    to:transfer.to,
                    value:parseUnits(transfer.amount,transfer.asset.decimals)
                };
                estimateGas=wallet.estimateGas(txRequest);
                //otherwise it's an erc20 token
            }else{
                const token = new Contract(transfer.asset.address, blockchain.abis.erc20, wallet);
                estimateGas = token.transfer.estimateGas(transfer.to,parseUnits(transfer.amount,transfer.asset.decimals));
                
            }
            const [gasCost,feeData,ethPriceRaw] = await Promise.all([
                estimateGas,
                provider.getFeeData(),
                fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${nativeAsset.coingeckoId}&vs_currencies=usd&x_cg_demo_api_key=${process.env.NEXT_PUBLIC_COINGECKO_API_KEY}`)
            ])
            const txCostEth = BigInt(gasCost) * BigInt(feeData.maxFeePerGas);
            const ethPrice=await ethPriceRaw.json();
            const scaleFactor = 100;
            const adjustedEthPrice = parseInt(ethPrice[nativeAsset.coingeckoId].usd.toFixed(2) * scaleFactor);
            const txCostUSD = txCostEth * BigInt(adjustedEthPrice)  / BigInt(scaleFactor);
            setTxCostEth(txCostEth);
            setTxCostUSD(txCostUSD);
        };
        init();
    },[]);

    const getTransactionFeeString = ()=>{
        return `${formatWeiAmount(txCostUSD,nativeAsset.decimals)} USD(${formatWeiAmount(txCostEth,nativeAsset.decimals)} ${nativeAsset.ticker}) `
    };

    const getTransactionUrl = hash =>{
        return `${chain.blockExplorer}/${hash}`;
    }

    const send=async()=>{
        setSending(true);
        try{
            let tx;
            if(!transfer.asset.address){
                //native asset
                const txRequest={
                    from:wallet.address,
                    to:transfer.to,
                    value:parseUnits(transfer.amount,transfer.asset.decimals)
                };
                tx = wallet.sendTransaction(txRequest);
            }
            else{
                //otherwise it's an erc20 token
                const token = new Contract(transfer.asset.address, blockchain.abis.erc20, wallet);
                tx = token.transfer(transfer.to,parseUnits(transfer.amount,transfer.asset.decimals));
            }
            const txResponse = await tx;
            const txReceipt = await txResponse.wait();
            console.log(txReceipt);
            if(parseInt(txReceipt.status!==1))throw new Error("Transaction failed");
            setTxHash(txReceipt.hash);
        }
        catch(error){
            console.log(error);
            setError(true);
        }
        finally{
            setSending(false);
        }
    };



    return (
        <div id={styles.overlay}>
            <div id={styles.transfer}>
                <h2 className="fw-bold text-center">Transfer details</h2>
                <div className="form-group mb-3">
                    <label>Network</label>
                    <input
                        type="text"
                        className="form-control mb-3"
                        name="network"
                        value={chain.name}
                        disabled={true}
                    />
                </div>
                <div className="form-group mb-3">
                    <label>From</label>
                    <input
                        type="text"
                        className="form-control mb-3"
                        name="from"
                        value={wallet.address}
                        disabled={true}
                    />
                </div>
                 <div className="form-group mb-3">
                    <label>To</label>
                    <input
                        type="text"
                        className="form-control mb-3"
                        name="to"
                        value={transfer.to}
                        disabled={true}
                    />
                </div>
                 <div className="form-group mb-3">
                    <label>Amount</label>
                    <input
                        type="text"
                        className="form-control mb-3"
                        name="amount"
                        value={transfer.amount}
                        disabled={true}
                    />
                </div>
                 <div className="form-group mb-3">
                    <label>Asset</label>
                    <input
                        type="text"
                        className="form-control mb-3"
                        name="asset"
                        value={transfer.asset.ticker}
                        disabled={true}
                    />
                </div>
                 <div className="form-group mb-3">
                    <label>Transaction fee</label>
                    <input
                        type="text"
                        className="form-control mb-3"
                        name="txFee"
                        value={txCostEth&&txCostUSD?getTransactionFeeString():"Loading..."}
                        disabled={true}
                    />
                </div>
                
                {sending && <div className="alert alert-info mt-3"><i className="bi bi-info-circle-fill"></i>Sending transaction...</div>}
                {txHash && <div className="alert alert-success mt-3"><i className="bi bi-check-circle-fill"></i>Transaction successful! - <Link href={getTransactionUrl(txHash)}>Transaction hash</Link></div>}
                {error && <div className="alert alert-danger mt-3"><i className="bi bi-exclamation-triangle-fill"></i>Transaction failed</div>}
                <div className="text-right">
                    <button className="btn btn-primary me-3" onClick={send}>Submit</button>
                    <button className="btn btn-secondary" onClick={()=>setShowTranferModal(false)}>Close</button>
                </div>
            </div>
        </div>
    );
}