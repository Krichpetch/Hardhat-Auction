// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.28;

abstract contract Auction {
    struct Product {
        string Brand;
        string SerialNumber;
    }

    enum AuctionState {
        STARTED,
        ENDED,
        CANCELLED
    }
    function bid() external payable virtual;
    function getMyBid(address bidder) public view virtual returns (uint256);
    function endAuction() external virtual;
    function cancelAuction() external virtual;
    function getProductInfo()
        external
        view
        virtual
        returns (string memory, string memory);
    function withdraw() external virtual;
    function getHighestBid() external view virtual returns (uint256);

    event WithdrawnEvent(address withdrawer, uint256 amount, uint256 timestamp);
    event EndedEvent(string message, uint256 timestamp);
    event CancelledEvent(string message, uint256 timestamp);
    event BidEvent(address bidder, uint256 amount, uint256 timestamp);
}
