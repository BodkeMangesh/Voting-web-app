fetch("/api/register", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(voter)
})
.then(res => res.json())
.then(data => alert("Registered. Voter ID: " + data.voterId));

fetch("/api/vote", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ voterId, candidate })
})
.then(res => res.json())
.then(data => alert(data.message));

fetch('/api/admin/summary')
  .then(res => res.json())
  .then(summary => {
    document.getElementById('totalVoters').innerText = summary.total;
    document.getElementById('seniors').innerText = summary.seniors;
    document.getElementById('eligible').innerText = summary.eligible;
    document.getElementById('districts').innerHTML =
      Object.entries(summary.districts).map(([d, c]) => `<li>${d}: ${c}</li>`).join("");
  });

  
fetch(`/api/search?q=${query}`)
  .then(res => res.json())
  .then(data => console.log(data));


  let voters = [];
  if (fs.existsSync(DATA_FILE)) {
    voters = JSON.parse(fs.readFileSync(DATA_FILE));
  }

  const results = voters.filter(v => 
    v.name.toLowerCase().includes(query) || 
    v.aadhaar.includes(query) || 
    v.mobile.includes(query)
  );

  res.json(results);
}); 

    voted: voters.filter(v => v.hasVoted).length,
    candidates: [...new Set(voters.map(v => v.votedFor))].length,
    voteDetails: voters.map(v => ({
      voterId: v.voterId,
      name: v.name,
      hasVoted: v.hasVoted,
      votedFor: v.votedFor,
      voteTime: v.voteTime
    })) 
    };
    res.json(summary);
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify([]));
    }   
     
    