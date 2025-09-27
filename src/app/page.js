"use client"
//require("dotenv").config();
import { useEffect, useState } from "react";

import { JsonRpcProvider , Wallet, Contract} from "ethers";
import styles from "./page.module.css";
import { formatWeiAmount } from "./utils";
import blockchain from "./blockchain.json";
import Logo from "./component/Logo.js";
import Transfer from "./component/Transfer";

const initialChain = blockchain.chains[0];
const initialNativeAsset = blockchain.assets.find((asset) => asset.id === initialChain.nativeAssetId );
const initialTokenAssets = blockchain.assets.filter(asset => (
  asset.chainId === initialNativeAsset.chainId
  && asset.id !== initialNativeAsset.id
));
const initialTransfer = {
  to:"0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC",
  amount:"1",
  asset:initialNativeAsset
};

export default function Home(){
  const [provider,setProvider] = useState(undefined);
  const [wallet,setWallet] = useState(undefined);
  const [chain,setChain] = useState(initialChain);
  const [nativeAsset,setNativeAsset] = useState(initialNativeAsset);
  const [tokenAssets,setTokenAssets] = useState(initialTokenAssets);
  const [transfer,setTransfer]=useState(initialTransfer);
  const [showTransferModal,setShowTranferModal]=useState(false);

  useEffect(() => {
    if (!wallet) {
        const provider = new JsonRpcProvider(process.env.NEXT_PUBLIC_LOCAL_RPC_URL);
        const wallet = Wallet.fromPhrase(process.env.NEXT_PUBLIC_MNEMONIC ,provider);
        setProvider(provider);
        setWallet(wallet);
    }
  }, []); 


  useEffect(() => {
    const init=async()=>{
      const calls = tokenAssets.map(token=>{
        const tokenContract = new Contract(token.address, blockchain.abis.erc20, wallet);
        return tokenContract.balanceOf(wallet.address);
      });
      calls.push(provider.getBalance(wallet.address));
      const results = await Promise.all(calls);
      const nativeBalance = results.pop();
      const newTokenAssets = tokenAssets.map((token,i)=>({...token,balance:results[i]}));
      setNativeAsset(nativeAsset => ({...nativeAsset,...{balance:nativeBalance}}));
      setTokenAssets(newTokenAssets);

    };
    if(wallet)init();
  },[wallet]);

  const handleInputChange=e=>{
    let {name,value}=e.target;
    if (name==="asset"){
      const ticker = value;
      value = [nativeAsset,...tokenAssets].find(asset => asset.ticker == ticker);
      value = value || {ticker};
    }
    if(name === "amount"){
      value=value.replaceAll(",","");
    }
    setTransfer({
      ...transfer,
      [name]:value
    });
  };

  const formatTransferAmount = (amount) =>{
    if(Number(amount) <= 1|| (amount.indexOf(".")!==-1 && !["1","2","3","4","5","6","7","8","9"].includes(amount.slice(-1)))){
      return amount;
    }
    return new Intl.NumberFormat(
        "en-US",
        {maximumFractionDigits:transfer.asset.decimals}
    ).format(amount);  
  };

  return(
    <div className ="container-fluid mt-5 d-flex justify-content-center">
      <div id="content" className="row">
        <div id="content-inner" className="col">
          <div className="text-center">
            <h1 id="title">Crypto Wallet</h1>
            <p id="sub-title" className="mt-4 fw-bold"><span>Manage your crypto assets safely.</span></p>
          </div>
          {wallet?(
            <>
            <div className={styles.overview}>
              <p>
                <Logo asset={nativeAsset}/>
                {nativeAsset.name}                
              </p>
              <p className={styles.address} >{wallet.address}</p>
              <p className={styles.balance} >{nativeAsset.balance && formatWeiAmount(nativeAsset.balance,18)} ETH</p>
            </div>
            <div className={styles.tokens}>
              {tokenAssets.map(token=>(
                <div key={token.id} className={styles.token}>
                  <Logo asset={token}/>
                  {`${token.name}:${token.balance && formatWeiAmount(token.balance,token.decimals)} ${token.ticker}`}
                </div>
              ))}
            </div>
              <div className={styles.transfer}>
                <div className="form-group mb-3">
                  <label >Transfer asset</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="ETH..."
                    name="asset"
                    value={transfer.asset.ticker}
                    onChange={handleInputChange}
                  />
                </div>
                 <div className="form-group mb-3">
                  <label >Transfer to</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="0xU8e..."
                    name="to"
                    value={transfer.to}
                    onChange={handleInputChange}
                    disabled={!transfer.asset.id}
                  />
                </div>
                 <div className="form-group mb-3">
                  <label >Transfer amount</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="1..."
                    name="amount"
                    value={formatTransferAmount(transfer.amount)}
                    onChange={handleInputChange}
                    disabled={!transfer.asset.id}
                  />
                </div>
                <button
                  className="btn btn-primary mt-4"
                  onClick={()=> setShowTranferModal(true)}
                  disabled={!transfer.asset.id || showTransferModal || !transfer.to || !transfer.amount}                 
                  >
                    Send
                </button>
                {showTransferModal && (
                  <Transfer
                  provider={provider}
                  wallet={wallet}
                  chain={chain}
                  nativeAsset={nativeAsset}
                  transfer={transfer}
                  setShowTranferModal={setShowTranferModal}              
                  />
                )}
              </div>
            </>
          ):"loading..."}
        </div>
      </div>
    </div>
  );
};