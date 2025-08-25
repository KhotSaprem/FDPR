// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title FederatedAggregationRegistry
 * @dev Enhanced smart contract for complete on-chain federated learning aggregation
 * Stores full aggregation results, participant weights, and metadata
 */
contract FederatedAggregationRegistry {
    struct ModelUpdate {
        string modelHash;
        address submitter;
        uint256 timestamp;
        uint256 roundId;
        string organizationId;
        uint256 dataSize;
        uint256 accuracy; // Scaled by 10000 (e.g., 8500 = 0.85)
        uint256 loss; // Scaled by 10000 (e.g., 1500 = 0.15)
        bytes32 weightsHash;
        string ipfsHash;
        bool isValid;
    }

    struct ParticipantWeight {
        address participant;
        uint256 weight; // Scaled by 10000
        uint256 dataContribution;
        uint256 qualityScore; // Scaled by 10000
    }

    struct AggregationResult {
        uint256 roundId;
        uint256 timestamp;
        address aggregator;
        uint256 participantCount;
        uint256 totalDataSize;
        uint256 aggregatedAccuracy; // Scaled by 10000
        uint256 aggregatedLoss; // Scaled by 10000
        bytes32 aggregatedWeightsHash;
        string aggregatedModelIPFS;
        uint256 convergenceScore; // Scaled by 10000
        uint256 fairnessScore; // Scaled by 10000
        bool isComplete;
    }

    struct FederatedRound {
        uint256 roundId;
        uint256 startTime;
        uint256 endTime;
        uint256 minParticipants;
        uint256 maxParticipants;
        uint256 aggregationThreshold; // Scaled by 100 (e.g., 80 = 80%)
        bool isActive;
        bool aggregationComplete;
        address[] participants;
        uint256 updateCount;
        string description;
    }

    // State variables
    mapping(uint256 => FederatedRound) public rounds;
    mapping(uint256 => ModelUpdate[]) public roundUpdates;
    mapping(uint256 => AggregationResult) public aggregationResults;
    mapping(uint256 => ParticipantWeight[]) public participantWeights;
    mapping(address => string) public organizationRegistry;
    mapping(string => bool) public registeredOrganizations;
    mapping(address => string) public addressToOrganization;

    uint256 public currentRoundId;
    uint256 public totalRounds;
    address public owner;

    // Events
    event RoundStarted(
        uint256 indexed roundId,
        uint256 startTime,
        uint256 minParticipants,
        uint256 maxParticipants,
        string description
    );

    event ModelUpdateSubmitted(
        uint256 indexed roundId,
        address indexed submitter,
        string modelHash,
        uint256 accuracy,
        uint256 loss,
        string organizationId
    );

    event AggregationTriggered(
        uint256 indexed roundId,
        uint256 participantCount,
        address indexed aggregator
    );

    event AggregationCompleted(
        uint256 indexed roundId,
        bytes32 aggregatedWeightsHash,
        string ipfsHash,
        uint256 aggregatedAccuracy,
        uint256 participantCount
    );

    event OrganizationRegistered(
        string organizationId,
        address indexed organizationAddress
    );

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    modifier onlyRegisteredOrganization() {
        require(
            bytes(addressToOrganization[msg.sender]).length > 0,
            "Organization not registered"
        );
        _;
    }

    modifier roundExists(uint256 roundId) {
        require(
            roundId <= currentRoundId && roundId > 0,
            "Round does not exist"
        );
        _;
    }

    modifier roundActive(uint256 roundId) {
        require(rounds[roundId].isActive, "Round is not active");
        require(block.timestamp <= rounds[roundId].endTime, "Round has ended");
        _;
    }

    constructor() {
        owner = msg.sender;
        currentRoundId = 0;
        totalRounds = 0;
    }

    /**
     * @dev Register an organization for federated learning
     * @param organizationId Unique identifier for the organization
     * @param organizationAddress Ethereum address of the organization
     */
    function registerOrganization(
        string memory organizationId,
        address organizationAddress
    ) external onlyOwner {
        require(
            !registeredOrganizations[organizationId],
            "Organization already registered"
        );
        require(
            bytes(addressToOrganization[organizationAddress]).length == 0,
            "Address already registered"
        );

        registeredOrganizations[organizationId] = true;
        addressToOrganization[organizationAddress] = organizationId;
        organizationRegistry[organizationAddress] = organizationId;

        emit OrganizationRegistered(organizationId, organizationAddress);
    }

    /**
     * @dev Start a new federated learning round
     * @param minParticipants Minimum number of participants required
     * @param maxParticipants Maximum number of participants allowed
     * @param duration Duration of the round in seconds
     * @param aggregationThreshold Percentage of participants required for aggregation (scaled by 100)
     * @param description Description of the round
     */
    function startRound(
        uint256 minParticipants,
        uint256 maxParticipants,
        uint256 duration,
        uint256 aggregationThreshold,
        string memory description
    ) external onlyOwner {
        require(minParticipants >= 2, "Minimum 2 participants required");
        require(
            maxParticipants >= minParticipants,
            "Max participants must be >= min participants"
        );
        require(duration > 0, "Duration must be positive");
        require(
            aggregationThreshold > 0 && aggregationThreshold <= 100,
            "Invalid aggregation threshold"
        );

        currentRoundId++;
        totalRounds++;

        rounds[currentRoundId] = FederatedRound({
            roundId: currentRoundId,
            startTime: block.timestamp,
            endTime: block.timestamp + duration,
            minParticipants: minParticipants,
            maxParticipants: maxParticipants,
            aggregationThreshold: aggregationThreshold,
            isActive: true,
            aggregationComplete: false,
            participants: new address[](0),
            updateCount: 0,
            description: description
        });

        emit RoundStarted(
            currentRoundId,
            block.timestamp,
            minParticipants,
            maxParticipants,
            description
        );
    }

    /**
     * @dev Submit a model update for a specific round
     * @param roundId The round to submit the update for
     * @param modelHash Hash of the model update
     * @param accuracy Model accuracy (scaled by 10000)
     * @param loss Model loss (scaled by 10000)
     * @param dataSize Size of training data used
     * @param weightsHash Hash of model weights
     * @param ipfsHash IPFS hash of the complete model
     */
    function submitModelUpdate(
        uint256 roundId,
        string memory modelHash,
        uint256 accuracy,
        uint256 loss,
        uint256 dataSize,
        bytes32 weightsHash,
        string memory ipfsHash
    )
        external
        onlyRegisteredOrganization
        roundExists(roundId)
        roundActive(roundId)
    {
        require(accuracy <= 10000, "Invalid accuracy value");
        require(dataSize > 0, "Data size must be positive");
        require(bytes(modelHash).length > 0, "Model hash cannot be empty");

        FederatedRound storage round = rounds[roundId];
        require(
            round.participants.length < round.maxParticipants,
            "Round is full"
        );

        // Check if participant already submitted for this round
        bool alreadyParticipating = false;
        for (uint256 i = 0; i < round.participants.length; i++) {
            if (round.participants[i] == msg.sender) {
                alreadyParticipating = true;
                break;
            }
        }

        if (!alreadyParticipating) {
            round.participants.push(msg.sender);
        }

        string memory organizationId = addressToOrganization[msg.sender];

        ModelUpdate memory update = ModelUpdate({
            modelHash: modelHash,
            submitter: msg.sender,
            timestamp: block.timestamp,
            roundId: roundId,
            organizationId: organizationId,
            dataSize: dataSize,
            accuracy: accuracy,
            loss: loss,
            weightsHash: weightsHash,
            ipfsHash: ipfsHash,
            isValid: true
        });

        roundUpdates[roundId].push(update);
        round.updateCount++;

        emit ModelUpdateSubmitted(
            roundId,
            msg.sender,
            modelHash,
            accuracy,
            loss,
            organizationId
        );

        // Check if aggregation threshold is met
        uint256 requiredParticipants = (round.participants.length *
            round.aggregationThreshold) / 100;
        if (
            round.updateCount >= requiredParticipants &&
            round.updateCount >= round.minParticipants
        ) {
            _triggerAggregation(roundId);
        }
    }

    /**
     * @dev Internal function to trigger aggregation
     * @param roundId The round to aggregate
     */
    function _triggerAggregation(uint256 roundId) internal {
        emit AggregationTriggered(
            roundId,
            rounds[roundId].participants.length,
            msg.sender
        );
    }

    /**
     * @dev Manually trigger aggregation for a round (owner only)
     * @param roundId The round to aggregate
     */
    function triggerAggregation(
        uint256 roundId
    ) external onlyOwner roundExists(roundId) {
        FederatedRound storage round = rounds[roundId];
        require(round.isActive, "Round is not active");
        require(!round.aggregationComplete, "Aggregation already completed");
        require(
            round.updateCount >= round.minParticipants,
            "Insufficient participants"
        );

        emit AggregationTriggered(
            roundId,
            round.participants.length,
            msg.sender
        );
    }

    /**
     * @dev Store aggregation result on-chain
     * @param roundId The round that was aggregated
     * @param aggregatedWeightsHash Hash of the aggregated model weights
     * @param aggregatedModelIPFS IPFS hash of the complete aggregated model
     * @param aggregatedAccuracy Aggregated accuracy (scaled by 10000)
     * @param aggregatedLoss Aggregated loss (scaled by 10000)
     * @param convergenceScore Convergence quality score (scaled by 10000)
     * @param fairnessScore Fairness score across participants (scaled by 10000)
     * @param weights Array of participant weights
     */
    function storeAggregationResult(
        uint256 roundId,
        bytes32 aggregatedWeightsHash,
        string memory aggregatedModelIPFS,
        uint256 aggregatedAccuracy,
        uint256 aggregatedLoss,
        uint256 convergenceScore,
        uint256 fairnessScore,
        ParticipantWeight[] memory weights
    ) external onlyOwner roundExists(roundId) {
        FederatedRound storage round = rounds[roundId];
        require(!round.aggregationComplete, "Aggregation already completed");
        require(
            weights.length == round.participants.length,
            "Weight count mismatch"
        );

        // Store aggregation result
        aggregationResults[roundId] = AggregationResult({
            roundId: roundId,
            timestamp: block.timestamp,
            aggregator: msg.sender,
            participantCount: round.participants.length,
            totalDataSize: _calculateTotalDataSize(roundId),
            aggregatedAccuracy: aggregatedAccuracy,
            aggregatedLoss: aggregatedLoss,
            aggregatedWeightsHash: aggregatedWeightsHash,
            aggregatedModelIPFS: aggregatedModelIPFS,
            convergenceScore: convergenceScore,
            fairnessScore: fairnessScore,
            isComplete: true
        });

        // Store participant weights
        for (uint256 i = 0; i < weights.length; i++) {
            participantWeights[roundId].push(weights[i]);
        }

        // Mark round as completed
        round.aggregationComplete = true;
        round.isActive = false;

        emit AggregationCompleted(
            roundId,
            aggregatedWeightsHash,
            aggregatedModelIPFS,
            aggregatedAccuracy,
            round.participants.length
        );
    }

    /**
     * @dev Calculate total data size for a round
     * @param roundId The round to calculate for
     * @return Total data size across all participants
     */
    function _calculateTotalDataSize(
        uint256 roundId
    ) internal view returns (uint256) {
        uint256 totalSize = 0;
        ModelUpdate[] memory updates = roundUpdates[roundId];

        for (uint256 i = 0; i < updates.length; i++) {
            totalSize += updates[i].dataSize;
        }

        return totalSize;
    }

    // View functions

    /**
     * @dev Get aggregation result for a round
     * @param roundId The round to get results for
     * @return The aggregation result
     */
    function getAggregationResult(
        uint256 roundId
    ) external view roundExists(roundId) returns (AggregationResult memory) {
        return aggregationResults[roundId];
    }

    /**
     * @dev Get all model updates for a round
     * @param roundId The round to get updates for
     * @return Array of model updates
     */
    function getRoundUpdates(
        uint256 roundId
    ) external view roundExists(roundId) returns (ModelUpdate[] memory) {
        return roundUpdates[roundId];
    }

    /**
     * @dev Get participant weights for a round
     * @param roundId The round to get weights for
     * @return Array of participant weights
     */
    function getParticipantWeights(
        uint256 roundId
    ) external view roundExists(roundId) returns (ParticipantWeight[] memory) {
        return participantWeights[roundId];
    }

    /**
     * @dev Get round information
     * @param roundId The round to get information for
     * @return The round information
     */
    function getRound(
        uint256 roundId
    ) external view roundExists(roundId) returns (FederatedRound memory) {
        return rounds[roundId];
    }

    /**
     * @dev Get current active round
     * @return The current round ID and information
     */
    function getCurrentRound()
        external
        view
        returns (uint256, FederatedRound memory)
    {
        if (currentRoundId == 0) {
            return (
                0,
                FederatedRound({
                    roundId: 0,
                    startTime: 0,
                    endTime: 0,
                    minParticipants: 0,
                    maxParticipants: 0,
                    aggregationThreshold: 0,
                    isActive: false,
                    aggregationComplete: false,
                    participants: new address[](0),
                    updateCount: 0,
                    description: ""
                })
            );
        }
        return (currentRoundId, rounds[currentRoundId]);
    }

    /**
     * @dev Check if aggregation is ready for a round
     * @param roundId The round to check
     * @return Whether aggregation can proceed
     */
    function isAggregationReady(
        uint256 roundId
    ) external view roundExists(roundId) returns (bool) {
        FederatedRound memory round = rounds[roundId];
        if (!round.isActive || round.aggregationComplete) {
            return false;
        }

        uint256 requiredParticipants = (round.participants.length *
            round.aggregationThreshold) / 100;
        return
            round.updateCount >= requiredParticipants &&
            round.updateCount >= round.minParticipants;
    }

    /**
     * @dev Get organization ID for an address
     * @param addr The address to look up
     * @return The organization ID
     */
    function getOrganizationByAddress(
        address addr
    ) external view returns (string memory) {
        return addressToOrganization[addr];
    }

    /**
     * @dev Check if organization is registered
     * @param organizationId The organization ID to check
     * @return Whether the organization is registered
     */
    function isOrganizationRegistered(
        string memory organizationId
    ) external view returns (bool) {
        return registeredOrganizations[organizationId];
    }

    /**
     * @dev Get total number of rounds
     * @return Total rounds created
     */
    function getTotalRounds() external view returns (uint256) {
        return totalRounds;
    }

    function getSystemStatistics()
        external
        view
        returns (
            uint256 totalRoundsCount,
            uint256 completedRounds,
            uint256 totalParticipants,
            uint256 totalUpdates
        )
    {
        totalRoundsCount = totalRounds;
        completedRounds = 0;
        totalParticipants = 0;
        totalUpdates = 0;

        for (uint256 i = 1; i <= currentRoundId; i++) {
            if (rounds[i].aggregationComplete) {
                completedRounds++;
            }
            totalParticipants += rounds[i].participants.length;
            totalUpdates += rounds[i].updateCount;
        }
    }
}
