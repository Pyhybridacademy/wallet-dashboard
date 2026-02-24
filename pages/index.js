import Link from 'next/link'
import { useState } from 'react'
import { ethers } from 'ethers'

export default function Home() {
  const [account, setAccount] = useState(null)
  const [balance, setBalance] = useState(null)
  const [loading, setLoading] = useState(false)
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [txHash, setTxHash] = useState(null)
  const [sending, setSending] = useState(false)
  const [txError, setTxError] = useState(null)
  const [transactions, setTransactions] = useState([])

  const fetchTransactions = async (address) => {
  try {
    const response = await fetch(
      `https://api.etherscan.io/v2/api?chainid=11155111&module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=1&offset=5&sort=desc&apikey=${process.env.NEXT_PUBLIC_ETHERSCAN_KEY}`
    )
    const data = await response.json()

    console.log('API status:', data.status)
    console.log('API message:', data.message)
    console.log('API result:', data.result)

    if (data.status === '1') {
      setTransactions(data.result)
    }
  } catch (error) {
    console.error('Failed to fetch transactions', error)
  }
}

  const connectWallet = async () => {
    if (!window.ethereum) {
      alert('Please install MetaMask to use this app')
      return
    }

    try {
      setLoading(true)
      const provider = new ethers.BrowserProvider(window.ethereum)
      const accounts = await provider.send('eth_requestAccounts', [])
      const userAccount = accounts[0]
      setAccount(userAccount)
      fetchTransactions(userAccount)

      const rawBalance = await provider.getBalance(userAccount)
      const ethBalance = ethers.formatEther(rawBalance)
      setBalance(parseFloat(ethBalance).toFixed(4))

    } catch (error) {
      console.error(error)
      alert('Something went wrong connecting your wallet')
    } finally {
      setLoading(false)
    }
  }

  const sendEth = async () => {
    if (!recipient || !amount) {
      alert('Please fill in both fields')
      return
    }

    if (!ethers.isAddress(recipient)) {
      alert('That is not a valid Ethereum address')
      return
    }

    try {
      setSending(true)
      setTxHash(null)
      setTxError(null)

      const provider = new ethers.BrowserProvider(window.ethereum)
      const signer = await provider.getSigner()

      const tx = await signer.sendTransaction({
        to: recipient,
        value: ethers.parseEther(amount)
      })

      setTxHash(tx.hash)
      await tx.wait()

      const rawBalance = await provider.getBalance(account)
      const ethBalance = ethers.formatEther(rawBalance)
      setBalance(parseFloat(ethBalance).toFixed(4))
      fetchTransactions(account)

      setRecipient('')
      setAmount('')

    } catch (error) {
      console.error(error)
      if (error.code === 4001) {
        setTxError('You rejected the transaction in MetaMask')
      } else {
        setTxError('Transaction failed. Check console for details.')
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Wallet Dashboard</h1>
      <p style={styles.subtitle}>Sepolia Testnet</p>
      <Link href="/bank" style={{ color: '#6366f1', fontSize: '0.9rem' }}>
  Go to Simple Bank
</Link>

<Link href="/token" style={{ color: '#6366f1', fontSize: '0.9rem', display: 'block', marginTop: '8px' }}>
  Go to Okuns Token
</Link>

      {!account ? (
        <button
          style={styles.button}
          onClick={connectWallet}
          disabled={loading}
        >
          {loading ? 'Connecting...' : 'Connect Wallet'}
        </button>
      ) : (
        <div>

          {/* Wallet Info Card */}
          <div style={styles.card}>
            <p style={styles.label}>Connected Address</p>
            <p style={styles.address}>{account}</p>

            <p style={styles.label}>ETH Balance</p>
            <p style={styles.balanceText}>{balance} ETH</p>
          </div>

          {/* Send ETH Card */}
          <div style={styles.card}>
            <h2 style={styles.cardTitle}>Send ETH</h2>

            <p style={styles.label}>Recipient Address</p>
            <input
              style={styles.input}
              type="text"
              placeholder="0x..."
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            />

            <p style={styles.label}>Amount (ETH)</p>
            <input
              style={styles.input}
              type="number"
              placeholder="0.001"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <button
              style={{
                ...styles.button,
                width: '100%',
                marginTop: '20px',
                opacity: sending ? 0.6 : 1
              }}
              onClick={sendEth}
              disabled={sending}
            >
              {sending ? 'Sending...' : 'Send ETH'}
            </button>

            {txError && (
              <div style={styles.errorBox}>
                <p>{txError}</p>
              </div>
            )}

            {txHash && (
              <div style={styles.successBox}>
                <p style={{ marginBottom: '8px' }}>Transaction Sent!</p>
                <a
                  href={`https://sepolia.etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styles.link}
                >
                  View on Sepolia Etherscan
                </a>
              </div>
            )}
          </div>

          {/* Transaction History Card */}
          {transactions.length > 0 && (
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Recent Transactions</h2>

              {transactions.map((tx) => {
                const isOutgoing = tx.from.toLowerCase() === account.toLowerCase()
                const valueInEth = parseFloat(ethers.formatEther(tx.value)).toFixed(4)
                const date = new Date(tx.timeStamp * 1000).toLocaleDateString()

                return (
                  <div key={tx.hash} style={styles.txRow}>

                    <span style={{
                      ...styles.badge,
                      backgroundColor: isOutgoing ? '#2d0a0a' : '#052e16',
                      color: isOutgoing ? '#f87171' : '#4ade80',
                    }}>
                      {isOutgoing ? 'OUT' : 'IN'}
                    </span>

                    <div style={styles.txMiddle}>
                      <p style={styles.txAddress}>
                        {isOutgoing
                          ? `To: ${tx.to.slice(0, 6)}...${tx.to.slice(-4)}`
                          : `From: ${tx.from.slice(0, 6)}...${tx.from.slice(-4)}`}
                      </p>
                      <p style={styles.txDate}>{date}</p>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <p style={{
                        color: isOutgoing ? '#f87171' : '#4ade80',
                        fontWeight: 'bold',
                      }}>
                        {isOutgoing ? '-' : '+'}{valueInEth} ETH
                      </p>
                      <a
                        href={`https://sepolia.etherscan.io/tx/${tx.hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={styles.link}
                      >
                        View
                      </a>
                    </div>

                  </div>
                )
              })}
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
    marginBottom: '20px',
    fontSize: '1.2rem',
  },
  label: {
    color: '#888888',
    fontSize: '0.85rem',
    marginBottom: '6px',
    marginTop: '20px',
  },
  address: {
    color: '#a5b4fc',
    fontSize: '0.9rem',
    wordBreak: 'break-all',
  },
  balanceText: {
    color: '#4ade80',
    fontSize: '1.8rem',
    fontWeight: 'bold',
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
  },
  errorBox: {
    marginTop: '20px',
    backgroundColor: '#2d0a0a',
    border: '1px solid #dc2626',
    borderRadius: '8px',
    padding: '16px',
    color: '#f87171',
  },
  link: {
    color: '#4ade80',
    fontSize: '0.9rem',
  },
  txRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 0',
    borderBottom: '1px solid #2a2a2a',
  },
  badge: {
    padding: '4px 10px',
    borderRadius: '6px',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    minWidth: '42px',
    textAlign: 'center',
  },
  txMiddle: {
    flex: 1,
  },
  txAddress: {
    color: '#a5b4fc',
    fontSize: '0.9rem',
    marginBottom: '2px',
  },
  txDate: {
    color: '#555555',
    fontSize: '0.8rem',
  },
}