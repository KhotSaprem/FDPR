// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract ModelUpdateRegistry {
    struct UpdateRecord {
        string updateHash;
        address submitter;
        uint256 timestamp;
        uint256 roundNumber;
        string organizationId;
        uint256 privacyEpsilon; // Scaled by 1000 (e.g., 500 = 0.5)
        uint256 contributionScore;
    }
    
    struct AggregationRecord {
        uint256 roundNumber;
        string aggregationHash;
        uint256 participantCount;
        uint256 timestamp;
        address aggregator;
        uint256 averageAccuracy; // Scaled by 10000 (e.g., 9234 = 0.9234)
    }
    
    UpdateRecord[] public updates;
    AggregationRecord[] public aggregations;
    mapping(string => bool) public registeredOrganizations;
    mapping(address => string) public addressToOrganization;
    mapping(uint256 => uint256[]) public roundUpdates; // roundNumber => updateIds
    
    address public owner;
    
    event UpdateStored(
        uint256 indexed updateId,
        string updateHash,
        address indexed submitter,
        uint256 roundNumber,
        string organizationId,
        uint256 contributionScore
    );
    
    event AggregationStored(
        uint256 indexed roundNumber,
        string aggregationHash,
        uint256 participantCount,
        address indexed aggregator
    );
    
    event OrganizationRegistered(
        string organizationId,
        address indexed organizationAddress
    );
    
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    modifier onlyRegisteredOrganization() {
        require(bytes(addressToOrganization[msg.sender]).length > 0, "Organization not registered");
        _;
    }
    
    constructor() {
        owner = msg.sender;
    }
    
    function addOrganization(string memory organizationId, address organizationAddress) public onlyOwner {
        require(!registeredOrganizations[organizationId], "Organization already registered");
        require(bytes(addressToOrganization[organizationAddress]).length == 0, "Address already registered");
        
        registeredOrganizations[organizationId] = true;
        addressToOrganization[organizationAddress] = organizationId;
        
        emit OrganizationRegistered(organizationId, organizationAddress);
    }
    
    function storeUpdateHash(
        string memory updateHash,
        uint256 roundNumber,
        uint256 privacyEpsilon,
        uint256 contributionScore
    ) public onlyRegisteredOrganization {
        uint256 updateId = updates.length;
        string memory organizationId = addressToOrganization[msg.sender];
        
        updates.push(UpdateRecord({
            updateHash: updateHash,
            submitter: msg.sender,
            timestamp: block.timestamp,
            roundNumber: roundNumber,
            organizationId: organizationId,
            privacyEpsilon: privacyEpsilon,
            contributionScore: contributionScore
        }));
        
        roundUpdates[roundNumber].push(updateId);
        
        emit UpdateStored(updateId, updateHash, msg.sender, roundNumber, organizationId, contributionScore);
    }
    
    function storeAggregationResult(
        uint256 roundNumber,
        string memory aggregationHash,
        uint256 participantCount,
        uint256 averageAccuracy
    ) public onlyOwner {
        aggregations.push(AggregationRecord({
            roundNumber: roundNumber,
            aggregationHash: aggregationHash,
            participantCount: participantCount,
            timestamp: block.timestamp,
            aggregator: msg.sender,
            averageAccuracy: averageAccuracy
        }));
        
        emit AggregationStored(roundNumber, aggregationHash, participantCount, msg.sender);
    }
    
    function getAllUpdates() public view returns (UpdateRecord[] memory) {
        return updates;
    }
    
    function getUpdateCount() public view returns (uint256) {
        return updates.length;
    }
    
    function getUpdate(uint256 index) public view returns (UpdateRecord memory) {
        require(index < updates.length, "Update does not exist");
        return updates[index];
    }
    
    function getUpdatesByRound(uint256 roundNumber) public view returns (UpdateRecord[] memory) {
        uint256[] memory updateIds = roundUpdates[roundNumber];
        UpdateRecord[] memory roundUpdateRecords = new UpdateRecord[](updateIds.length);
        
        for (uint256 i = 0; i < updateIds.length; i++) {
            roundUpdateRecords[i] = updates[updateIds[i]];
        }
        
        return roundUpdateRecords;
    }
    
    function getUpdatesByOrganization(string memory organizationId) public view returns (UpdateRecord[] memory) {
        uint256 count = 0;
        
        // First pass: count matching updates
        for (uint256 i = 0; i < updates.length; i++) {
            if (keccak256(bytes(updates[i].organizationId)) == keccak256(bytes(organizationId))) {
                count++;
            }
        }
        
        // Second pass: collect matching updates
        UpdateRecord[] memory orgUpdates = new UpdateRecord[](count);
        uint256 index = 0;
        
        for (uint256 i = 0; i < updates.length; i++) {
            if (keccak256(bytes(updates[i].organizationId)) == keccak256(bytes(organizationId))) {
                orgUpdates[index] = updates[i];
                index++;
            }
        }
        
        return orgUpdates;
    }
    
    function getAllAggregations() public view returns (AggregationRecord[] memory) {
        return aggregations;
    }
    
    function getAggregationCount() public view returns (uint256) {
        return aggregations.length;
    }
    
    function getAggregation(uint256 index) public view returns (AggregationRecord memory) {
        require(index < aggregations.length, "Aggregation does not exist");
        return aggregations[index];
    }
    
    function getAggregationByRound(uint256 roundNumber) public view returns (AggregationRecord memory) {
        for (uint256 i = 0; i < aggregations.length; i++) {
            if (aggregations[i].roundNumber == roundNumber) {
                return aggregations[i];
            }
        }
        revert("Aggregation for round not found");
    }
    
    function isOrganizationRegistered(string memory organizationId) public view returns (bool) {
        return registeredOrganizations[organizationId];
    }
    
    function getOrganizationByAddress(address addr) public view returns (string memory) {
        return addressToOrganization[addr];
    }
    
    function getRoundUpdateCount(uint256 roundNumber) public view returns (uint256) {
        return roundUpdates[roundNumber].length;
    }
}