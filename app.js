class HypeMeterApp {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.contract = null;
        this.userAddress = null;
        this.selectedScore = null;
        
        // Contract details
        this.contractAddress = "0x1dBbDfAE7aa10FC6fD461A5CbCEaD6579425fa19";
        this.contractABI = [
            {
                "inputs": [],
                "name": "getAverageHypeScore",
                "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
                "stateMutability": "view",
                "type": "function"
            },
            {
                "inputs": [],
                "name": "getTotalParticipants",
                "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
                "stateMutability": "view",
                "type": "function"
            },
            {
                "inputs": [],
                "name": "totalHypeScore",
                "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
                "stateMutability": "view",
                "type": "function"
            },
            {
                "inputs": [{"internalType": "uint256", "name": "_score", "type": "uint256"}],
                "name": "submitHypeScore",
                "outputs": [],
                "stateMutability": "nonpayable",
                "type": "function"
            },
            {
                "inputs": [{"internalType": "address", "name": "", "type": "address"}],
                "name": "hasVoted",
                "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
                "stateMutability": "view",
                "type": "function"
            }
        ];

        this.init();
    }

    async init() {
        this.bindEvents();
        await this.checkMetaMask();
    }

    bindEvents() {
        // Connect wallet button
        document.getElementById('connectWallet').addEventListener('click', () => {
            this.connectWallet();
        });

        // Score selection
        document.querySelectorAll('.score-option').forEach(option => {
            option.addEventListener('click', (e) => {
                this.selectScore(parseInt(e.currentTarget.dataset.score));
            });
        });

        // Submit vote button
        document.getElementById('submitVote').addEventListener('click', () => {
            this.submitVote();
        });
    }

    async checkMetaMask() {
        if (typeof window.ethereum !== 'undefined') {
            this.provider = new ethers.providers.Web3Provider(window.ethereum);
            try {
                const accounts = await this.provider.listAccounts();
                if (accounts.length > 0) {
                    await this.handleWalletConnected(accounts[0]);
                }
            } catch (error) {
                console.log('No connected accounts found');
            }
        } else {
            this.showError('🦊 Please install MetaMask to use this dApp!');
        }
    }

    async connectWallet() {
        try {
            await window.ethereum.request({ method: 'eth_requestAccounts' });
            const accounts = await this.provider.listAccounts();
            await this.handleWalletConnected(accounts[0]);
        } catch (error) {
            this.showError('❌ Failed to connect wallet: ' + error.message);
        }
    }

    async handleWalletConnected(address) {
        this.userAddress = address;
        this.signer = this.provider.getSigner();
        this.contract = new ethers.Contract(this.contractAddress, this.contractABI, this.signer);

        // Update UI
        document.getElementById('connectionStatus').className = 'status-connected';
        document.getElementById('connectionStatus').textContent = '✅ Wallet Connected';
        document.getElementById('connectWallet').style.display = 'none';
        document.getElementById('userInfo').classList.remove('hidden');
        document.getElementById('userAddress').textContent = this.formatAddress(address);
        
        // Check voting status and load data
        await this.checkVotingStatus();
        await this.loadContractData();
        
        // Show voting section if not voted
        document.getElementById('votingSection').classList.remove('hidden');
    }

    async checkVotingStatus() {
        try {
            const hasVoted = await this.contract.hasVoted(this.userAddress);
            const statusElement = document.getElementById('votingStatus');
            
            if (hasVoted) {
                statusElement.innerHTML = '✅ <strong>You have already voted!</strong>';
                statusElement.style.color = '#4CAF50';
                document.getElementById('submitVote').disabled = true;
                document.querySelector('.score-options').style.opacity = '0.5';
            } else {
                statusElement.innerHTML = '🎯 <strong>Ready to vote!</strong> Choose your hype level below';
                statusElement.style.color = '#feca57';
            }
        } catch (error) {
            console.error('Error checking voting status:', error);
        }
    }

    selectScore(score) {
        this.selectedScore = score;
        
        // Update UI
        document.querySelectorAll('.score-option').forEach(option => {
            option.classList.remove('active');
        });
        document.querySelector(`[data-score="${score}"]`).classList.add('active');
        
        // Enable submit button
        document.getElementById('submitVote').disabled = false;
        
        // Add some fun feedback
        this.showFeedback(`Selected: ${score}/10 ${this.getScoreEmoji(score)}`);
    }

    getScoreEmoji(score) {
        const emojis = ['😴', '😕', '😐', '🙂', '😊', '🎉', '🔥', '⚡', '🚀', '💫'];
        return emojis[score - 1] || '🎯';
    }

    async submitVote() {
        if (!this.selectedScore) {
            this.showError('❌ Please select a hype score first!');
            return;
        }

        try {
            const submitBtn = document.getElementById('submitVote');
            submitBtn.disabled = true;
            submitBtn.innerHTML = '⏳ Submitting...';

            const tx = await this.contract.submitHypeScore(this.selectedScore);
            
            this.showFeedback('🔄 Transaction sent! Waiting for confirmation...');
            
            await tx.wait();
            
            this.showFeedback('🎉 Vote submitted successfully!', 'success');
            
            // Update UI
            await this.checkVotingStatus();
            await this.loadContractData();
            
            // Reset selection
            this.selectedScore = null;
            document.querySelectorAll('.score-option').forEach(option => {
                option.classList.remove('active');
            });
            
        } catch (error) {
            console.error('Error submitting vote:', error);
            this.showError('❌ Failed to submit vote: ' + error.message);
            document.getElementById('submitVote').disabled = false;
            document.getElementById('submitVote').innerHTML = '🗳️ Submit Your Hype';
        }
    }

    async loadContractData() {
        try {
            const [totalParticipants, averageScore, totalHypeScore] = await Promise.all([
                this.contract.getTotalParticipants(),
                this.contract.getAverageHypeScore(),
                this.contract.totalHypeScore()
            ]);

            // Update UI
            document.getElementById('totalParticipants').textContent = totalParticipants.toString();
            document.getElementById('averageScore').textContent = averageScore.toString();
            document.getElementById('totalHype').textContent = totalHypeScore.toString();

            // Update hype meter
            const average = parseInt(averageScore.toString());
            const meterFill = document.getElementById('meterFill');
            meterFill.style.width = `${(average / 10) * 100}%`;

            // Add some sparkle when data loads
            this.addSparkleEffect();

        } catch (error) {
            console.error('Error loading contract data:', error);
        }
    }

    addSparkleEffect() {
        const resultsSection = document.querySelector('.results-section');
        const sparkle = document.createElement('div');
        sparkle.innerHTML = '✨';
        sparkle.style.position = 'absolute';
        sparkle.style.fontSize = '2rem';
        sparkle.style.animation = 'bounce 0.5s ease';
        sparkle.style.pointerEvents = 'none';
        
        resultsSection.style.position = 'relative';
        resultsSection.appendChild(sparkle);
        
        setTimeout(() => sparkle.remove(), 500);
    }

    formatAddress(address) {
        return `${address.slice(0, 6)}...${address.slice(-4)}`;
    }

    showFeedback(message, type = 'info') {
        // Create temporary feedback element
        const feedback = document.createElement('div');
        feedback.textContent = message;
        feedback.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? 'rgba(76, 175, 80, 0.9)' : 'rgba(33, 150, 243, 0.9)'};
            color: white;
            padding: 15px 20px;
            border-radius: 10px;
            z-index: 1000;
            backdrop-filter: blur(10px);
            border: 1px solid rgba(255,255,255,0.2);
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(feedback);
        
        setTimeout(() => {
            feedback.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => feedback.remove(), 300);
        }, 3000);
    }

    showError(message) {
        this.showFeedback(message, 'error');
    }
}

// Add CSS for feedback animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Initialize app when page loads
window.addEventListener('load', () => {
    new HypeMeterApp();
});

// Add some interactive cursor effects
document.addEventListener('mousemove', (e) => {
    const cursor = document.createElement('div');
    cursor.innerHTML = '✨';
    cursor.style.cssText = `
        position: fixed;
        left: ${e.clientX}px;
        top: ${e.clientY}px;
        pointer-events: none;
        z-index: 9999;
        font-size: 12px;
        animation: fadeOut 1s ease-out forwards;
    `;
    document.body.appendChild(cursor);
    
    setTimeout(() => cursor.remove(), 1000);
});

// Add fadeOut animation for cursor
const cursorStyle = document.createElement('style');
cursorStyle.textContent = `
    @keyframes fadeOut {
        0% { opacity: 1; transform: scale(1); }
        100% { opacity: 0; transform: scale(0.5); }
    }
`;
document.head.appendChild(cursorStyle);