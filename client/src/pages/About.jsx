function About() {
  return (
    <div>
      <h1>About ApplyTrack</h1>

      <h2>What it does</h2>
      <p>
        ApplyTrack is a placement tracker for NITW students. The placement cell
        posts company drives, and each student sees the drives they are
        eligible for, applies, and tracks progress in one place.
      </p>

      <h2>Why it is useful</h2>
      <p>
        Drive details usually arrive scattered across mails and messages.
        ApplyTrack keeps the package, role, eligibility and last date together,
        shows whether you have already applied, and reminds you which
        deadlines are close.
      </p>

      <h2>Main features</h2>
      <ul>
        <li>Sign in with your college email (@student.nitw.ac.in)</li>
        <li>Drives are shown only to the departments they are open to</li>
        <li>Applied / Not applied marking on every drive</li>
        <li>Track each application: Applied, Interview, Offer or Rejected</li>
        <li>Notes on every application</li>
        <li>Dashboard with counts, status bars and upcoming deadlines</li>
        <li>Deadlines page: upcoming, due today and overdue</li>
        <li>Admin page for the placement cell to post drives</li>
      </ul>

      <h2>Built with</h2>
      <p>React, Express.js, Node.js and MongoDB Atlas (the MERN stack).</p>

      <h2>Limitations</h2>
      <p>
        This is a learning project. Sign-in checks the email domain but does
        not verify the mailbox or use a password, so it should not be used for
        real placement data.
      </p>
    </div>
  );
}

export default About;