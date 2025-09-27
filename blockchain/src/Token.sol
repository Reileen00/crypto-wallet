pragma solidity ^0.8.0;

import "@openzeppelin-contracts-5.4.0/token/ERC20/ERC20.sol";
contract Token is ERC20{
    uint8 private __decimals;
    constructor(string memory name,string memory ticker,uint initialBalance,uint8 _decimals) ERC20(name,ticker){
        _mint(msg.sender,initialBalance);
        _decimals=__decimals;
    }

    function decimals() public view override returns (uint8){
        return __decimals;
    }
}