// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract HypeMeter {
    // State Variables
    uint public totalHypeScore;
    uint public totalParticipants;
    mapping(address => bool) public hasVoted;
    
    // Events
    event HypeScoreSubmitted(address indexed participant, uint score);
    
    // Write Function - Submit Hype Score
    function submitHypeScore(uint _score) external {
        require(_score >= 1 && _score <= 10, "Score must be between 1-10");
        require(!hasVoted[msg.sender], "You have already voted!");
        
        totalHypeScore += _score;
        totalParticipants++;
        hasVoted[msg.sender] = true;
        
        emit HypeScoreSubmitted(msg.sender, _score);
    }
    
    // Read Function - Get Total Participants
    function getTotalParticipants() external view returns (uint) {
        return totalParticipants;
    }
    
    // Read Function - Get Average Hype Score
    function getAverageHypeScore() external view returns (uint) {
        if (totalParticipants == 0) {
            return 0;
        }
        return totalHypeScore / totalParticipants;
    }
    
    // Read Function - Check if user has voted
    function hasUserVoted(address _user) external view returns (bool) {
        return hasVoted[_user];
    }
}