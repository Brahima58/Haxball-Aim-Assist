// ==UserScript==
// @name         Haxball Vuruş Nişangahı
// @namespace    http://tampermonkey.net/
// @version      5.1
// @description  Karakter siyah çizgiyle nişan alır, top yörüngesi kırmızı çizgi
// @match        *://*.haxball.com/*
// @match        *://haxball.com/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const origArc = CanvasRenderingContext2D.prototype.arc;
    const origFill = CanvasRenderingContext2D.prototype.fill;
    const origStroke = CanvasRenderingContext2D.prototype.stroke;

    let currentArc = null;
    let ballPos = null;
    let prevBallPos = null;
    let ballVx = 0;
    let ballVy = 0;
    let stationaryFrames = 0;

    let myPlayerPos = null;
    let myPlayerRadius = 15;


    CanvasRenderingContext2D.prototype.arc = function(x, y, radius, startAngle, endAngle, counterclockwise) {
        if (Math.abs(endAngle - Math.PI * 2) < 0.1) {
            currentArc = { x, y, radius };
        } else {
            currentArc = null;
        }
        return origArc.apply(this, arguments);
    };


    CanvasRenderingContext2D.prototype.stroke = function() {
        const result = origStroke.apply(this, arguments);
        if (currentArc) {
            const stroke = String(this.strokeStyle).toLowerCase().replace(/\s+/g, '');
            if ((stroke.includes('255,255,255') || stroke === '#ffffff') && currentArc.radius >= 12 && currentArc.radius <= 30) {
                myPlayerPos = { x: currentArc.x, y: currentArc.y };
                myPlayerRadius = currentArc.radius;
            }
        }
        return result;
    };


    CanvasRenderingContext2D.prototype.fill = function() {
        const result = origFill.apply(this, arguments);

        if (currentArc) {
            const fill = String(this.fillStyle).toLowerCase().replace(/\s+/g, '');
            const isBallColor = (fill === '#ffffff' || fill === 'rgb(255,255,255)' || fill === '#ffff00' || fill === 'rgb(255,255,0)');

            // Top tespiti
            if (isBallColor && currentArc.radius >= 5 && currentArc.radius <= 14.5) {
                const x = currentArc.x;
                const y = currentArc.y;
                const ballRadius = currentArc.radius;
                ballPos = { x, y, radius: ballRadius };

                if (prevBallPos) {
                    const dx = x - prevBallPos.x;
                    const dy = y - prevBallPos.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist > 0.001) {
                        stationaryFrames = 0;
                        if (dist < 60) {
                            ballVx = dx;
                            ballVy = dy;
                        } else {
                            ballVx = 0;
                            ballVy = 0;
                        }
                        prevBallPos = { x, y };
                    } else {
                        stationaryFrames++;
                        if (stationaryFrames > 8) {
                            ballVx = 0;
                            ballVy = 0;
                        }
                    }
                } else {
                    prevBallPos = { x, y };
                }

                const matrix = this.getTransform();
                const speed = Math.hypot(ballVx, ballVy);


                if (speed > 0.15) {

                    const damping = 0.99;


                    const totalDistX = ballVx / (1 - damping);
                    const totalDistY = ballVy / (1 - damping);

                    const stopX = x + totalDistX;
                    const stopY = y + totalDistY;

                    this.save();
                    this.beginPath();
                    this.moveTo(x, y);
                    this.lineTo(stopX, stopY);

                    this.strokeStyle = 'rgba(255, 30, 30, 0.9)';
                    this.lineWidth = 3.5 / matrix.a;
                    this.stroke();


                    this.beginPath();
                    this.arc(stopX, stopY, 4 / matrix.a, 0, Math.PI * 2);
                    this.fillStyle = 'rgba(255, 30, 30, 0.9)';
                    this.fill();
                    this.restore();
                }


                if (myPlayerPos) {
                    const aimDx = x - myPlayerPos.x;
                    const aimDy = y - myPlayerPos.y;
                    const aimDist = Math.hypot(aimDx, aimDy);

                    if (aimDist > 1 && aimDist < 180) {
                        const dirX = aimDx / aimDist;
                        const dirY = aimDy / aimDist;
                        const lineLength = 350;

                        const endX = x + dirX * lineLength;
                        const endY = y + dirY * lineLength;

                        this.save();
                        this.beginPath();
                        this.setLineDash([8 / matrix.a, 6 / matrix.a]);
                        this.moveTo(x, y);
                        this.lineTo(endX, endY);

                        const kickReach = myPlayerRadius + ballRadius + 6;
                        if (aimDist <= kickReach) {
                            this.strokeStyle = 'rgba(0, 255, 100, 0.95)';
                        } else {
                            this.strokeStyle = 'rgba(255, 220, 0, 0.75)';
                        }

                        this.lineWidth = 3 / matrix.a;
                        this.stroke();
                        this.restore();
                    }
                }
            }
            currentArc = null;
        }
        return result;
    };
})();