const { expect } = require("chai");
const { ethers } = require("hardhat");
const Product = require("../ignition/modules/product.json");

describe("MyAuction", function () {
  let myAuction;
  let auction;
  let owner
  let bidders;
  const sampleAmounts = [1,1.2,1.5,2,2.5,3]; //Sample bids amounts in Ethers
  const sampleBidAmountsWei = sampleAmounts.map(amount => ethers.parseEther(amount.toString())); //Convert to Wei

  beforeEach(async function () {
    // Deploy the MyAuction contract using the Ignition module
    const myAuction = await ethers.getContractFactory("myAuction");
    auction = await myAuction.deploy(Product.Brand, Product.SerialNumber, Product.Duration);
    [owner, ...bidders] = await ethers.getSigners(); // Get the owner and bidders accounts
  });

  it("should return the product details correctly", async function () {
    const [returnedBrand, returnedSerialNumber] = await auction.getProductInfo();
    expect(returnedBrand).to.equal(Product.Brand);
    expect(returnedSerialNumber).to.equal(Product.SerialNumber);
  });

  //test of bid function
  it("should allow users to make a bid", async () =>{
    //simulate bidding sequence from predefined amounts
    for(let i = 0; i < sampleBidAmountsWei.length; i++){ //Loop through sample amounts to simulate bidding sequence
      const ct = await auction.connect(bidders[i]); //Connect wallet to smart contract (Contract with attached wallet)
      const tx = await ct.bid({value: sampleBidAmountsWei[i]}); //tx points to transaction received. The transactional result
      const receipt = await tx.wait(); //Wait for the transaction to be mined

      expect (receipt.status).to.equal(1); //Check if the transaction was successful
      const hBidAmount = await ct.highestBid(); //Get the current highest bid
      expect(hBidAmount).to.equal(sampleBidAmountsWei[i]); //Check if the highest bid is updated correctly
    
      const bidAmount = await auction.getMyBid(bidders[i]);
      expect(bidAmount).to.equal(sampleBidAmountsWei[i]); //Check if the bidder's bid amount is recorded correctly
    }
  });

  //test of endAuction function
  it("should end the auction and declare the winner", async () => {
    for(let i = 0; i < sampleBidAmountsWei.length; i++){ //Loop through sample amounts to simulate bidding sequence
      const ct = await auction.connect(bidders[i]); //Connect wallet to smart contract (Contract with attached wallet)
      const tx = await ct.bid({value: sampleBidAmountsWei[i]}); //tx points to transaction received. The transactional result
      const receipt = await tx.wait(); //Wait for the transaction to be mined
    }
    const ct = await auction.connect(owner); //Connect wallet to smart contract (Contract with attached wallet)
    const state1 = await ct.STATE(); //Get the current state of the auction
    expect(state1).to.equal(0); //AS.STARTED is 0
    const tx = await ct.endAuction(); //End the auction
    await tx.wait(); //Wait for the transaction to be mined
    const state2 = await ct.STATE();
    expect(state2).to.equal(1); //AS.ENDED is 1
  });

  //test of cancelAuction function
  it("should allow the owner to cancel the auction", async () => {
      for(let i = 0; i < sampleBidAmountsWei.length; i++){ //Loop through sample amounts to simulate bidding sequence
      const ct = await auction.connect(bidders[i]); //Connect wallet to smart contract (Contract with attached wallet)
      const tx = await ct.bid({value: sampleBidAmountsWei[i]}); //tx points to transaction received. The transactional result
      const receipt = await tx.wait(); //Wait for the transaction to be mined
    }
    const ct = await auction.connect(owner); //Connect wallet to smart contract (Contract with attached wallet)
    const state1 = await ct.STATE(); //Get the current state of the auction
    expect(state1).to.equal(0); //AS.STARTED is 0
    const tx = await ct.cancelAuction(); //Cancel the auction
    await tx.wait(); //Wait for the transaction to be mined
    const state2 = await ct.STATE();
    expect(state2).to.equal(2); //AS.CANCELLED is 2
  });

  //test of withdraw function
  it("should make withdrawals after auction has ended", async () => {
      for(let i = 0; i < sampleBidAmountsWei.length; i++){ //Loop through sample amounts to simulate bidding sequence
      const ct = await auction.connect(bidders[i]); //Connect wallet to smart contract (Contract with attached wallet)
      const tx = await ct.bid({value: sampleBidAmountsWei[i]}); //tx points to transaction received. The transactional result
      const receipt = await tx.wait(); //Wait for the transaction to be mined
    }
    const ct = await auction.connect(owner); //Connect wallet to smart contract (Contract with attached wallet)
    const state1 = await ct.STATE(); //Get the current state of the auction
    expect(state1).to.equal(0); //AS.STARTED is 0
    const tx = await ct.endAuction(); //End the auction
    await tx.wait(); //Wait for the transaction to be mined
    const state2 = await ct.STATE();
    expect(state2).to.equal(1); //AS.ENDED is 1

    const highestBidder = await ct.highestBidder(); //Get the highest bidder
     for (let i = 0; i < sampleBidAmountsWei.length; i++) {
      if (bidders[i].address != highestBidder) {
        const ct = await auction.connect(bidders[i]);
        await expect(ct.withdraw()).to.changeEtherBalance(bidders[i], sampleBidAmountsWei[i]);
      } else {
        const ct = await auction.connect(bidders[i]);
        await expect(ct.withdraw()).to.be.revertedWith("You cannot make a withdraw");
      }
    }
    _ct = await auction.connect(owner);
    const highestBid = await _ct.highestBid();
    await expect(_ct.withdraw()).to.changeEtherBalance(owner, highestBid);
  });

  //test of withdraw function for cancelled auctions
  it("should make withdrawals after auction has been cancelled", async () => {
    for(let i = 0; i < sampleBidAmountsWei.length; i++){
      const ct = await auction.connect(bidders[i]);
      const tx = await ct.bid({value: sampleBidAmountsWei[i]});
      await tx.wait();
    }

    const ct = await auction.connect(owner);
    const state1 = await ct.STATE();
    expect(state1).to.equal(0); // AS.STARTED is 0

    const tx = await ct.cancelAuction(); // Cancel the auction
    await tx.wait();

    const state2 = await ct.STATE();
    expect(state2).to.equal(2); // AS.CANCELLED is 2

    // When cancelled, ALL bidders (including highest) should get refunds
    for (let i = 0; i < sampleBidAmountsWei.length; i++) {
      const bidderCt = await auction.connect(bidders[i]);
      await expect(bidderCt.withdraw()).to.changeEtherBalance(bidders[i], sampleBidAmountsWei[i]);
    }

    //Owner receives nothing on cancel (no winning bid to collect)
    const ownerCt = await auction.connect(owner);
    await expect(ownerCt.withdraw()).to.be.revertedWith("You cannot make a withdraw");
  });
});
