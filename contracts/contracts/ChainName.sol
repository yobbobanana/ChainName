// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ChainName {
    struct Name {
        address owner;
        string name;
        string resolver; // arbitrary data/address string
        uint256 expiresAt;
        uint256 registeredAt;
    }

    uint256 public constant YEAR_PRICE = 0.01 ether;

    Name[] public names;
    mapping(string => uint256) public nameToId;
    mapping(string => bool) public registered;
    mapping(address => uint256[]) private myNames;

    function register(string calldata name, uint256 years) external payable returns (uint256) {
        require(years > 0, "Min 1 year");
        require(msg.value == YEAR_PRICE * years, "Wrong price");
        require(!registered[name] || names[nameToId[name]].expiresAt < block.timestamp, "Name taken");
        require(bytes(name).length >= 3, "Too short");
        uint256 id = names.length;
        names.push(Name(msg.sender, name, "", block.timestamp + years * 365 days, block.timestamp));
        nameToId[name] = id;
        registered[name] = true;
        myNames[msg.sender].push(id);
        return id;
    }

    function setResolver(uint256 id, string calldata resolver) external {
        require(names[id].owner == msg.sender, "Not owner");
        require(names[id].expiresAt >= block.timestamp, "Expired");
        names[id].resolver = resolver;
    }

    function transfer(uint256 id, address newOwner) external {
        require(names[id].owner == msg.sender, "Not owner");
        names[id].owner = newOwner;
        myNames[newOwner].push(id);
    }

    function resolve(string calldata name) external view returns (string memory) {
        require(registered[name], "Not registered");
        uint256 id = nameToId[name];
        require(names[id].expiresAt >= block.timestamp, "Expired");
        return names[id].resolver;
    }

    function getName(uint256 id) external view returns (Name memory) { return names[id]; }
    function getMyNames() external view returns (uint256[] memory) { return myNames[msg.sender]; }
    function totalNames() external view returns (uint256) { return names.length; }
}
