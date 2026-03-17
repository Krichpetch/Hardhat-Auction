// This setup uses Hardhat Ignition to manage smart contract deployments.
// This setup uses Hardhat Ignition to manage smart contract deployments.
// Learn more about it at https://hardhat.org/ignition

const { buildModule } = require("@nomicfoundation/hardhat-ignition/modules");
const { Brand, SerialNumber, Duration } = require("./product.json");  

module.exports = buildModule("MyAuctionModule", (m) => {
  const brand = m.getParameter("brand", Brand);
  const serialNumber = m.getParameter("serialNumber", SerialNumber);
  const duration = m.getParameter("duration", Duration);

  const myAuction = m.contract("myAuction", [brand, serialNumber, duration]);

  return { myAuction };
});
