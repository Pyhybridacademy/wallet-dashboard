import { useState } from 'react'
import { ethers } from 'ethers'
import Link from 'next/link'
import SimpleBank from '../constants/SimpleBank.json'

export default function Bank() {
  const [account, setAccount] = useState(null)
  const [walletBalance, setWalletBalance] = useState(null)
  const [bankBalance, setBankBalance] = useState(null)
  const [loading, setLoading] = useState(false)
  const [depositAmount, setDepositAmount] = useState('')
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [txStatus, setTxStatus] = useState(null)
  const [txHash, setTxHash] = useState(null)
  const [error, setError] = useState(null)

  const getContract = async (needSigner = false) => {
    const provider = new ethers.BrowserProvider(window.ethereum)
    const signerOrProvider = needSigner ? await provider.getSigner() : provider

    return new ethers.Contract(
      process.env.NEXT_PUBLIC_SIMPLEBANK_ADDRESS,
      SimpleBank,
      signerOrProvider
    )
  }

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert('Please install MetaMask')
      return
    }

    try {
      setLoading(true)
      const provider = new ethers.BrowserProvider(window.ethereum)
      const accounts = await provider.send('eth_requestAccounts', [])
      const userAccount = accounts[0]
      setAccount(userAccount)

      // Fetch wallet ETH balance
      const rawBalance = await provider.getBalance(userAccount)
      setWalletBalance(parseFloat(ethers.formatEther(rawBalance)).toFixed(4))

      // ✅ Fixed: passing true so signer is used — contract knows who is asking
      const contract = await getContract(true)
      const rawBankBalance = await contract.getBalance()
      console.log('Bank balance on connect:', rawBankBalance.toString())
      setBankBalance(parseFloat(ethers.formatEther(rawBankBalance)).toFixed(4))

    } catch (error) {
      console.error(error)
      alert('Failed to connect wallet')
    } finally {
      setLoading(false)
    }
  }

  const refreshBalances = async () => {
    // Wait for blockchain state to fully update
    await new Promise((resolve) => setTimeout(resolve, 2000))

    const provider = new ethers.BrowserProvider(window.ethereum)
    const rawWallet = await provider.getBalance(account)
    setWalletBalance(parseFloat(ethers.formatEther(rawWallet)).toFixed(4))

    // ✅ Fixed: passing true so signer is used — contract knows who is asking
    const contract = await getContract(true)
    const rawBank = await contract.getBalance()
    console.log('Bank balance after refresh:', rawBank.toString())
    setBankBalance(parseFloat(ethers.formatEther(rawBank)).toFixed(4))
  }

  const depositEth = async () => {
    if (!depositAmount) return
    try {
      setError(null)
      setTxHash(null)
      setTxStatus('Waiting for approval in MetaMask...')

      const contract = await getContract(true)

      const tx = await contract.deposit({
        value: ethers.parseEther(depositAmount)
      })

      setTxStatus('Transaction submitted, waiting for confirmation...')
      setTxHash(tx.hash)

      await tx.wait()

      setTxStatus('Deposit successful!')
      setDepositAmount('')
      await refreshBalances()

    } catch (err) {
      console.error(err)
      if (err.code === 4001) {
        setError('You rejected the transaction')
      } else {
        setError('Deposit failed. Check console for details.')
      }
      setTxStatus(null)
    }
  }

  const withdrawEth = async () => {
    if (!withdrawAmount) return
    try {
      setError(null)
      setTxHash(null)
      setTxStatus('Waiting for approval in MetaMask...')

      const contract = await getContract(true)

      const amountInWei = ethers.parseEther(withdrawAmount)
      const tx = await contract.withdraw(amountInWei)

      setTxStatus('Transaction submitted, waiting for confirmation...')
      setTxHash(tx.hash)

      await tx.wait()

      setTxStatus('Withdrawal successful!')
      setWithdrawAmount('')
      await refreshBalances()

    } catch (err) {
      console.error(err)
      if (err.code === 4001) {
        setError('You rejected the transaction')
      } else {
        setError('Withdrawal failed. You may not have enough balance in the bank.')
      }
      setTxStatus(null)
    }
  }

  return (
    <div style={styles.container}>

      <Link href="/" style={styles.backLink}>
        Back to Wallet Dashboard
      </Link>

      <h1 style={styles.title}>Simple Bank</h1>
      <p style={styles.subtitle}>Sepolia Testnet</p>

      {!account ? (
        <button style={styles.button} onClick={connectWallet} disabled={loading}>
          {loading ? 'Connecting...' : 'Connect Wallet'}
        </button>
      ) : (
        <div>

          {/* Balance Cards */}
          <div style={styles.balanceRow}>
            <div style={styles.balanceCard}>
              <p style={styles.label}>Wallet Balance</p>
              <p style={styles.balanceText}>{walletBalance} ETH</p>
            </div>
            <div style={styles.balanceCard}>
              <p style={styles.label}>Bank Balance</p>
              <p style={{ ...styles.balanceText, color: '#a5b4fc' }}>{bankBalance} ETH</p>
            </div>
          </div>

          {/* Deposit Card */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Deposit ETH</h2>
            <p style={styles.label}>Amount to Deposit</p>
            <input
              style={styles.input}
              type="number"
              placeholder="0.001"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
            />
            <button
              style={{ ...styles.button, width: '100%', marginTop: '16px' }}
              onClick={depositEth}
            >
              Deposit
            </button>
          </div>

          {/* Withdraw Card */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Withdraw ETH</h2>
            <p style={styles.label}>Amount to Withdraw</p>
            <input
              style={styles.input}
              type="number"
              placeholder="0.001"
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
            />
            <button
              style={{ ...styles.button, width: '100%', marginTop: '16px', backgroundColor: '#7c3aed' }}
              onClick={withdrawEth}
            >
              Withdraw
            </button>
          </div>

          {/* Transaction Status */}
          {txStatus && (
            <div style={styles.successBox}>
              <p>{txStatus}</p>
              {txHash && (
                
                <a
                  href={`https://sepolia.etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styles.link}
                >
                  View on Etherscan
                </a>
              )}
            </div>
          )}

          {error && (
            <div style={styles.errorBox}>
              <p>{error}</p>
            </div>
          )}

        </div>
      )}
    </div>
  )
}

const styles = {
  container: {
    maxWidth: '600px',
    margin: '60px auto',
    padding: '20px',
    textAlign: 'center',
  },
  backLink: {
    color: '#888888',
    fontSize: '0.9rem',
    textDecoration: 'none',
    display: 'block',
    marginBottom: '30px',
    textAlign: 'left',
  },
  title: {
    fontSize: '2rem',
    marginBottom: '8px',
    color: '#ffffff',
  },
  subtitle: {
    color: '#6366f1',
    marginBottom: '40px',
    fontSize: '0.9rem',
    fontWeight: 'bold',
    letterSpacing: '1px',
    textTransform: 'uppercase',
  },
  button: {
    backgroundColor: '#6366f1',
    color: '#ffffff',
    border: 'none',
    padding: '14px 32px',
    borderRadius: '8px',
    fontSize: '1rem',
    cursor: 'pointer',
  },
  balanceRow: {
    display: 'flex',
    gap: '16px',
    marginBottom: '20px',
  },
  balanceCard: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    border: '1px solid #2a2a2a',
    borderRadius: '12px',
    padding: '20px',
    textAlign: 'left',
  },
  card: {
    backgroundColor: '#1a1a1a',
    border: '1px solid #2a2a2a',
    borderRadius: '12px',
    padding: '30px',
    textAlign: 'left',
    marginBottom: '20px',
  },
  cardTitle: {
    color: '#ffffff',
    marginBottom: '16px',
    fontSize: '1.2rem',
  },
  label: {
    color: '#888888',
    fontSize: '0.85rem',
    marginBottom: '6px',
  },
  balanceText: {
    color: '#4ade80',
    fontSize: '1.5rem',
    fontWeight: 'bold',
    marginTop: '8px',
  },
  input: {
    width: '100%',
    backgroundColor: '#0f0f0f',
    border: '1px solid #2a2a2a',
    borderRadius: '8px',
    padding: '12px',
    color: '#ffffff',
    fontSize: '1rem',
    outline: 'none',
  },
  successBox: {
    marginTop: '20px',
    backgroundColor: '#052e16',
    border: '1px solid #16a34a',
    borderRadius: '8px',
    padding: '16px',
    color: '#4ade80',
    textAlign: 'left',
  },
  errorBox: {
    marginTop: '20px',
    backgroundColor: '#2d0a0a',
    border: '1px solid #dc2626',
    borderRadius: '8px',
    padding: '16px',
    color: '#f87171',
    textAlign: 'left',
  },
  link: {
    color: '#4ade80',
    fontSize: '0.9rem',
    display: 'block',
    marginTop: '8px',
  },
}