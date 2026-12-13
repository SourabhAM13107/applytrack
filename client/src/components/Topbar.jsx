function Topbar() {
  const user = JSON.parse(localStorage.getItem("user"));

  return (
    <header className="topbar">
      <div>
        <div className="topbar-hello">Welcome back, {user.name}</div>
        <div className="topbar-sub">
          NIT Warangal placement tracker
        </div>
      </div>

      <div className="profile">
        <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
        <div>
          <div className="profile-name">{user.name}</div>
          <div className="profile-mail">
            {user.department} · {user.role}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Topbar;